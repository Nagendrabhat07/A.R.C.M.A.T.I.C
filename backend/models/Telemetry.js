const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  projectId: { type: String, required: true, index: true },
  http_context: Object,
  security_telemetry: Object,
  analysis: Object,
  timestamp: { type: Date, default: Date.now }
}, {
  timeseries: {
    timeField: 'timestamp',
    metaField: 'projectId',
    granularity: 'seconds'
  }
});

module.exports = mongoose.model('Telemetry', telemetrySchema);
