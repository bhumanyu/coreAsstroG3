import {describe,it,expect} from 'vitest';
import {parseServerConfig} from '../src/config/serverConfig';
import {AI05F_MODEL} from '../src/ai/providerContract';
const env={DATABASE_URL:'postgresql://localhost/coreastro',ALLOWED_ORIGINS:'https://app.example.invalid'};
describe('server config',()=>{
 it('defaults remote execution off',()=>expect(parseServerConfig(env).COREASTRO_REMOTE_AI_ENABLED).toBe(false));
 it('accepts the certified provider model when remote execution is enabled',()=>{
  const config=parseServerConfig({...env,COREASTRO_REMOTE_AI_ENABLED:'true',OPENAI_API_KEY:'test-only',OPENAI_MODEL:AI05F_MODEL});
  expect(config.OPENAI_MODEL).toBe(AI05F_MODEL);
 });
 it.each([{}, {...env,DATABASE_URL:'https://invalid'}, {...env,ALLOWED_ORIGINS:'*'}, {...env,REQUEST_DEADLINE_MS:'30001'}, {...env,COREASTRO_REMOTE_AI_ENABLED:'1'}, {...env,COREASTRO_REMOTE_AI_ENABLED:'true'}, {...env,DB_LOCK_TIMEOUT_MS:'5000',DB_STATEMENT_TIMEOUT_MS:'1000'}])('rejects invalid configuration',input=>expect(()=>parseServerConfig(input)).toThrow('Invalid server configuration'));
 it('does not leak credential values on validation errors',()=>{expect(()=>parseServerConfig({...env,DATABASE_URL:'PRIVATE_SECRET'})).toThrow(/^Invalid server configuration: DATABASE_URL$/);});
});
