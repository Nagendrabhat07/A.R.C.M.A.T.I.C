const mongoose = require('mongoose');
// TIME-SERIES SCHEMA 
const telemetrySchema = new mongoose.Schema({
  // Time-Series collections REQUIRE a Date field
  timestamp: { type: Date, default: Date.now }, 
  app_id: { type: String, required: true },
  http_context: {
    path: String
  },
  security_telemetry: {
    sqli_flag: Boolean
  }
}, {
  // This special configuration turns it into a Time-Series collection
  timeseries: {
    timeField: 'timestamp',
    metaField: 'app_id',      
    granularity: 'seconds'     // Tells Mongo this data arrives frequently
  }
});
module.exports = mongoose.model('Telemetry', telemetrySchema);
