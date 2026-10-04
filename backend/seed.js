const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function seed() {
    await mongoose.connect('mongodb://localhost:27017/arcmatic');
    const Project = mongoose.connection.collection('projects');
    
    const projectId = "arc-proj-7d4ca6f2";
    const apiKey = "arc_live_e7033858b2b9c6c8b193a6c3cd6935c6560f9a5e254373f38b171819abf748d8";
    const hashedApiKey = await bcrypt.hash(apiKey, 10);
    
    await Project.insertOne({
        projectId: projectId,
        apiKey: hashedApiKey,
        appName: "TaskFlow test"
    });
    console.log("Project seeded");
    process.exit(0);
}
seed();
