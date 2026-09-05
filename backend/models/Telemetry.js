const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  app_id: { type: String, required: true },
  http_context: {
    path: { type: String }
  },
  security_telemetry: {
    packet_rate: { type: Number, required: true },
    cpu_load: { type: Number, required: true },
    sqli_flag: { type: Boolean, default: false }
  }
}, {
  timeseries: {
    timeField: 'timestamp',
    metaField: 'app_id',
    granularity: 'seconds'
  }
});

module.exports = mongoose.model('Telemetry', telemetrySchema);