const mongoose = require('mongoose');
async function s() { 
    await mongoose.connect('mongodb://localhost:27017/arcmatic'); 
    await mongoose.connection.collection('projects').updateOne({projectId: 'arc-proj-7d4ca6f2'}, {$set: {ownerId: 'test_owner'}}); 
    console.log('Updated'); 
    process.exit(0); 
} 
s();
