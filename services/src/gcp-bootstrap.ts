import { Client, escapeLiteral } from 'pg';

// A one-shot staging job. The web/ledger service never receives the admin URL.
function configuredUrl(value: string | undefined): URL {
  try { return new URL(value ?? ''); }
  catch { throw new Error('A staging database URL is missing or invalid'); }
}
const stageAdmin = configuredUrl(process.env.TERRA_STAGE_ADMIN_URL);
const runtimeDb = configuredUrl(process.env.DATABASE_URL);
if (process.env.TERRA_GCP_ENV !== 'peoplewelcome-stage-202611' ||
    stageAdmin.hostname !== runtimeDb.hostname ||
    runtimeDb.pathname !== '/terra_stage' || runtimeDb.username !== 'terra_stage' ||
    !/^[a-f0-9]{64}$/.test(runtimeDb.password)) throw new Error('Not an isolated Terra staging target');
// Private IP addresses are not listed in the instance certificate SAN. Check
// the pinned Cloud SQL server CA rather than using a generic trust store or
// disabling verification. Match the TLS configuration of the dedicated login.
for (const key of ['sslmode', 'sslrootcert', 'uselibpqcompat']) {
  const value = runtimeDb.searchParams.get(key);
  if (!value) throw new Error('Staging database TLS configuration is missing');
  stageAdmin.searchParams.set(key, value);
}
const options = { connectionTimeoutMillis: 10000, statement_timeout: 15000 };
const admin = new Client({ ...options, connectionString: stageAdmin.toString() });
try {
  await admin.connect();
  await admin.query("SELECT pg_advisory_lock(2061202601)");
  const role = await admin.query("SELECT rolcanlogin, rolsuper, rolcreatedb, rolcreaterole FROM pg_roles WHERE rolname='terra_stage'");
  if (!role.rowCount) {
    await admin.query(`CREATE ROLE terra_stage LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD ${escapeLiteral(runtimeDb.password)}`);
  } else if (!role.rows[0].rolcanlogin || role.rows[0].rolsuper || role.rows[0].rolcreatedb || role.rows[0].rolcreaterole) {
    throw new Error('Unexpected existing Terra database role');
  }
  const existing = await admin.query("SELECT 1 FROM pg_database WHERE datname='terra_stage'");
  if (!existing.rowCount) await admin.query('CREATE DATABASE terra_stage');
  await admin.query('REVOKE CONNECT, TEMPORARY ON DATABASE terra_stage FROM PUBLIC');
  await admin.query('GRANT CONNECT ON DATABASE terra_stage TO terra_stage');
  stageAdmin.pathname = '/terra_stage';
  const dedicated = new Client({ ...options, connectionString: stageAdmin.toString() });
  try {
    await dedicated.connect();
    await dedicated.query('GRANT CREATE ON SCHEMA public TO terra_stage');
  } finally { await dedicated.end(); }
  const runtime = new Client({ ...options, connectionString: runtimeDb.toString() });
  try {
    await runtime.connect();
    const access = await runtime.query("SELECT current_database() AS database, current_user AS username, has_schema_privilege(current_user, 'public', 'CREATE') AS writable");
    if (access.rows[0].database !== 'terra_stage' || access.rows[0].username !== 'terra_stage' || !access.rows[0].writable) throw new Error('Runtime access mismatch');
  } finally { await runtime.end(); }
  console.log('Terra staging database and scoped login verified.');
} catch (error) {
  // An SQL or URL error may reference credentials. Emit only a safe error code.
  console.error('Database bootstrap failed:', String((error as { code?: string }).code ?? 'validation'));
  process.exitCode = 1;
} finally { await admin.end(); }
