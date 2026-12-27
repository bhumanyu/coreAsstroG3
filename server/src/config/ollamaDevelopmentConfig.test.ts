import {describe,expect,it} from 'vitest';
import {parseServerConfig} from './serverConfig';

const base:NodeJS.ProcessEnv={
  NODE_ENV:'development',HOST:'127.0.0.1',PORT:'8081',
  DATABASE_URL:'postgresql://example:example@127.0.0.1:5432/coreastro',
  ALLOWED_ORIGINS:'http://localhost:3000',
  COREASTRO_APPLICATION_AI_ENABLED:'true',
  COREASTRO_BUILD_REVISION:'a'.repeat(40),
  COREASTRO_REMOTE_AI_ENABLED:'false',
  COREASTRO_DEV_OLLAMA_ENABLED:'true'
};
describe('development-only Ollama safety gate',()=>{
  it('permits independent loopback provider without OpenAI credentials',()=>{
    const cfg=parseServerConfig({...base});
    expect(cfg.COREASTRO_DEV_OLLAMA_ENABLED).toBe(true);
    expect(cfg.COREASTRO_REMOTE_AI_ENABLED).toBe(false);
    expect(cfg.COREASTRO_DEV_OLLAMA_MODEL).toBe('qwen2.5:3b');
    expect(cfg.COREASTRO_DEV_OLLAMA_TIMEOUT_MS).toBe(25000);
  });
  it.each([
    {NODE_ENV:'production'},
    {NODE_ENV:'test'},
    {HOST:'0.0.0.0'},
    {HOST:'192.168.1.10'},
    {ALLOWED_ORIGINS:'https://app.example.com'},
    {ALLOWED_ORIGINS:'http://localhost:3000,http://192.168.1.10:3000'},
    {COREASTRO_APPLICATION_AI_ENABLED:'false'},
    {COREASTRO_DEV_OLLAMA_TIMEOUT_MS:'30000'},
    {COREASTRO_DEV_OLLAMA_MODEL:'qwen2.5:latest'},
    {COREASTRO_REMOTE_AI_ENABLED:'true',OPENAI_API_KEY:'test-key',OPENAI_MODEL:'gpt-6-luna'},
  ])('rejects unsafe or conflicting option %#',override=>{
    expect(()=>parseServerConfig({...base,...override})).toThrow('Invalid server configuration');
  });
});
