import { IncomingForm } from "formidable";
import { v2 as cloudinary } from "cloudinary";

export const config = {
  api: {
    bodyParser: false
  }
};

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      keepExtensions: true,
      multiples: false
    });

    form.parse(req, (err, fields, files) => {
      if (err) reject(err);
      else resolve({ fields, files });
    });
  });
}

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
    const { fields, files } = await parseForm(req);

    const uploadedFile = Array.isArray(files.source_file)
      ? files.source_file[0]
      : files.source_file;

    if (!uploadedFile) {
      return res.status(400).json({ error: "Missing source_file" });
    }

    const titleValue = Array.isArray(fields.title) ? fields.title[0] : fields.title;
    const title = titleValue || uploadedFile.originalFilename || "uploaded-file";

    const publicId = title.replace(/\.[^.]+$/, "");

    const result = await cloudinary.uploader.upload(uploadedFile.filepath, {
      public_id: publicId,
      resource_type: "image",
      overwrite: true
    });

    return res.status(200).json({
      id: result.public_id,
      name: title,
      url: result.secure_url
    });
  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
