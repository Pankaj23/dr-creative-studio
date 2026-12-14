import { parentPort, workerData } from 'node:worker_threads';
import { SimulationStore } from '../src/server/store.ts';
import { SimulationService } from '../src/server/workflow.ts';
const store = new SimulationStore(workerData.file);
let result;
try { result = { ok: true, value: new SimulationService(store).execute(workerData.actor, workerData.kind, workerData.input, workerData.key) }; }
catch (error) { result = { ok: false, code: error.code, message: error.message }; }
finally { store.close(); }
parentPort.postMessage(result);
