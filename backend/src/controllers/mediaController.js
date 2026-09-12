const cloudinary = require('../config/cloudinary');
const axios = require('axios');
const fs = require('fs');

const uploadAndStitchMedia = async (req, res, next) => {
  try {
    const files = req.files;
    if (!files || !files.post) {
      return res.status(400).json({ success: false, error: 'postImpact buffer is absolutely strictly required' });
    }

    const pre1File = files.pre1 ? files.pre1[0] : null;
    const pre2File = files.pre2 ? files.pre2[0] : null;
    const postFile = files.post[0];
    const trimOffset = parseFloat(req.body.trimOffset || 0);

    const uploads = [];
    
    // Concurrently upload whichever chunks physically exist to save time natively
    if (pre1File) uploads.push(cloudinary.uploader.upload(pre1File.path, { resource_type: 'video', folder: 'haven/crashes' }).then(res => ({ id: 'pre1', data: res })));
    if (pre2File) uploads.push(cloudinary.uploader.upload(pre2File.path, { resource_type: 'video', folder: 'haven/crashes' }).then(res => ({ id: 'pre2', data: res })));
    uploads.push(cloudinary.uploader.upload(postFile.path, { resource_type: 'video', folder: 'haven/crashes' }).then(res => ({ id: 'post', data: res })));

    console.log(`[Media] Uploading multi-chunk sequence to Cloudinary...`);
    const results = await Promise.all(uploads);
    
    // Map IDs safely
    const cloudIds = {};
    results.forEach(r => cloudIds[r.id] = r.data.public_id);

    // Clean up local temp files asynchronously
    if (pre1File) fs.unlink(pre1File.path, () => {});
    if (pre2File) fs.unlink(pre2File.path, () => {});
    fs.unlink(postFile.path, () => {});

    console.log(`[Media] Uploads successful:`, Object.keys(cloudIds));

    // Determine the base chronological video natively
    let baseId = null;
    if (pre1File) baseId = cloudIds.pre1;
    else if (pre2File) baseId = cloudIds.pre2;
    else baseId = cloudIds.post;

    const transformation = [];

    // If pre1 is the base, we trim off the mathematically unneeded past to ensure strict 15s pre-impact!
    if (pre1File && trimOffset > 0) {
       transformation.push({ start_offset: trimOffset });
    }

    // Splice pre2 if it exists and wasn't the base
    if (pre1File && pre2File) {
       transformation.push({ flags: "splice", overlay: "video:" + cloudIds.pre2.replace(/\//g, ':') });
       transformation.push({ flags: "layer_apply" });
    }

    // Splice post if it exists and wasn't the base
    if ((pre1File || pre2File) && cloudIds.post) {
       transformation.push({ flags: "splice", overlay: "video:" + cloudIds.post.replace(/\//g, ':') });
       transformation.push({ flags: "layer_apply" });
    }

    // Assemble the native Cloudinary URL dynamically based on our generated multiplex array natively
    const stitchedVideoUrl = cloudinary.url(baseId, {
      resource_type: 'video',
      format: 'mp4',
      transformation: transformation
    });

    const extractedAudioUrl = cloudinary.url(baseId, {
      resource_type: 'video',
      format: 'mp3',
      transformation: transformation
    });

    console.log(`[Media] Splice Rendering Links Generated:`);
    console.log(` -> ${stitchedVideoUrl}`);

    // Call TinyURL strictly ensuring it won't crash the pipeline natively
    let shortVideoUrl = stitchedVideoUrl;
    let shortAudioUrl = extractedAudioUrl;
    
    try {
      console.log(`[Media] Shrinking URLs via Authenticated TinyURL API...`);
      
      const config = {
        headers: {
          'Authorization': `Bearer ${process.env.TINYURL_API_KEY}`,
          'Content-Type': 'application/json'
        }
      };

      const vRes = await axios.post('https://api.tinyurl.com/create', { url: stitchedVideoUrl, domain: "tinyurl.com" }, config);
      shortVideoUrl = vRes.data.data.tiny_url;

      const aRes = await axios.post('https://api.tinyurl.com/create', { url: extractedAudioUrl, domain: "tinyurl.com" }, config);
      shortAudioUrl = aRes.data.data.tiny_url;

      console.log(`[Media] Authenticated TinyURL Completed: ${shortVideoUrl}`);
    } catch(err) {
      console.error(`[Media] Authenticated TinyURL failed!`, err?.response?.data || err.message);
      console.log(`[Media] Using raw Cloudinary links as fallback...`);
    }

    res.status(200).json({
      success: true,
      data: {
        video_url: shortVideoUrl,
        audio_url: shortAudioUrl,
        raw_urls: { stitch: stitchedVideoUrl, audio: extractedAudioUrl }
      }
    });

  } catch (error) {
    console.error('[Media Webhook Error]', error);
    next(error);
  }
};

module.exports = { uploadAndStitchMedia };
