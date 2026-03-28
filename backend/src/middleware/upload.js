const multer = require('multer');
const path = require('path');

// Configure Multer to store files temporarily in memory or disk
// Cloudinary uploader takes a local file path usually. We can use diskStorage for large media files.
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Save to OS temp directory
    cb(null, require('os').tmpdir());
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadParams = multer({ storage: storage });

module.exports = {
  uploadEngine: uploadParams.fields([
    { name: 'pre1', maxCount: 1 },
    { name: 'pre2', maxCount: 1 },
    { name: 'post', maxCount: 1 }
  ])
};
