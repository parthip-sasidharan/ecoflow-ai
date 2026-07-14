const fetch = require('node-fetch');
async function run() {
  const res = await fetch('http://localhost:3000/api/route-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pickups: [{ citizenName: 'test', category: 'Plastic', binColor: 'Blue', timestamp: new Date().toISOString() }] })
  });
  const data = await res.text();
  console.log(data);
}
run();
