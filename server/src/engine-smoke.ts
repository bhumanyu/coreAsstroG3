// Separate verification entry: not imported by the health-only server.
import { calculateHoroscope } from '../../src/engine/astroEngine';
import { executeAi03Explanation } from '../../src/ai/server/ai03Execution';
if (typeof calculateHoroscope !== 'function' || typeof executeAi03Explanation !== 'function') throw new Error('Node engine import failed');
