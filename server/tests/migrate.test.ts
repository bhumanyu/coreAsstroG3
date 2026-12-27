import {describe,it,expect,vi} from 'vitest';
import type {Pool} from 'pg';
import {migrate,migrationsReady,readMigrations} from '../src/database/migrate';
describe('migration ledger',()=>{
 it('skips pre-aborted readiness and discards results after abort',async()=>{
  const migrations=await readMigrations(new URL('../migrations/',import.meta.url));
  const c=new AbortController();const query=vi.fn(async()=>{c.abort();return {rows:migrations};});
  const pool={query} as unknown as Pool;
  expect(await migrationsReady(pool,migrations,c.signal)).toBe(false);
  expect(query).toHaveBeenCalledOnce();
  expect(await migrationsReady(pool,migrations,c.signal)).toBe(false);
  expect(query).toHaveBeenCalledOnce();
 });
 it('applies once, verifies all checksums and rejects drift',async()=>{
  const migrations=await readMigrations(new URL('../migrations/',import.meta.url));
  const rows:{name:string;checksum:string}[]=[];
  const query=vi.fn(async(sql:string,args?:string[])=>{
   if(sql.startsWith('SELECT name'))return {rows:[...rows]};
   if(sql.startsWith('INSERT INTO schema_migrations')&&args)rows.push({name:args[0],checksum:args[1]});
   return {rows:[]};
  });
  const release=vi.fn();
  const pool={connect:async()=>({query,release}),query} as unknown as Pool;
  expect(await migrationsReady(pool,migrations)).toBe(false);
  await migrate(pool,migrations);await migrate(pool,migrations);
  for(const m of migrations)expect(query.mock.calls.filter(([sql])=>sql===m.sql)).toHaveLength(1);
  expect(await migrationsReady(pool,migrations)).toBe(true);
  rows[0].checksum='changed';
  expect(await migrationsReady(pool,migrations)).toBe(false);
  await expect(migrate(pool,migrations)).rejects.toThrow('Migration history mismatch');
  expect(release).toHaveBeenCalledTimes(3);
 });
});
