require('dotenv').config({ path: '../.env' }); // Load from root .env
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Haven Backend Server running on port ${PORT}`);
});
