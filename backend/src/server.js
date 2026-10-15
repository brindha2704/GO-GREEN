const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const app = require('./app');

const PORT = process.env.PORT || 5000;

let server = null;
if (require.main === module) {
  server = app.listen(PORT, () => {
    console.log(`🌿 GO-GREEN API server running on port ${PORT}`);
    console.log(`📡 Health check available at http://localhost:${PORT}/api/health`);
  });
}

module.exports = { app, server };
