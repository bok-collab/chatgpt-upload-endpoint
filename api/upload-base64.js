import { v2 as cloudinary } from "cloudinary";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb"
    }
  }
};

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const expectedToken = process.env.UPLOAD_TOKEN;
  const auth = req.headers.authorization;

  if (expectedToken && auth !== `Bearer ${expectedToken}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const { filename, image_base64, mime_type } = req.body || {};

    if (!filename) {
      return res.status(400).json({ error: "Missing filename" });
    }

    if (!image_base64) {
      return res.status(400).json({ error: "Missing image_base64" });
    }

    const cleanBase64 = image_base64.includes(",")
      ? image_base64.split(",")[1]
      : image_base64;

    const safeMimeType = mime_type || "image/jpeg";
    const dataUri = `data:${safeMimeType};base64,${cleanBase64}`;

    const publicId = filename.replace(/\.[^.]+$/, "");

    const result = await cloudinary.uploader.upload(dataUri, {
      public_id: publicId,
      resource_type: "image",
      overwrite: true,
      use_filename: false,
      unique_filename: false
    });

    return res.status(200).json({
      id: result.public_id,
      name: filename,
      url: result.secure_url
    });
  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
