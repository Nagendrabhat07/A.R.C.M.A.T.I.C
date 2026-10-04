const mongoose = require('mongoose');

async function test() {
    await fetch('http://localhost:5001/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: "test@example.com", password: "<script>alert(1)</script>" })
    });

    console.log("Request sent, waiting for telemetry to be saved...");
    await new Promise(r => setTimeout(r, 2000));

    await mongoose.connect('mongodb://localhost:27017/arcmatic');
    const Telemetry = mongoose.connection.collection('telemetries');
    const lastTelemetry = await Telemetry.find().sort({_id: -1}).limit(1).toArray();
    
    console.log(JSON.stringify(lastTelemetry, null, 2));
    process.exit(0);
}

test();
