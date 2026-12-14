if (process.env.NODE_ENV === 'production' || process.env.DR_CREATIVE_ENV === 'production') throw new Error('Local simulation is disabled in production configuration.');
await import('./build.mjs');
const { SimulationStore } = await import('../src/server/store.ts');
const { SimulationService } = await import('../src/server/workflow.ts');
const { createSimulationServer } = await import('../src/server/http.ts');
const { AuthStore } = await import('../src/server/auth.ts');
const store = new SimulationStore('.local-simulation/studio.sqlite');
const authStore = new AuthStore('.local-simulation/auth.sqlite');
const service = new SimulationService(store);
const server = createSimulationServer(service, { mode: 'local-simulation', staticDir: 'dist', authStore });
server.listen(3000, '127.0.0.1', () => console.log('LOCAL SIMULATION ONLY · http://127.0.0.1:3000/simulation · synthetic identities, payments and notices; production disabled.'));
function stop() { server.close(() => { authStore.close(); store.close(); process.exit(0); }); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
