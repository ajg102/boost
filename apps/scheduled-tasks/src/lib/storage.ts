import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

export class StorageService {
  private readonly s3: S3Client;
  constructor(private readonly bucket: string, region: string) {
    this.s3 = new S3Client({ region });
  }

  async putJson(key: string, payload: unknown) {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: JSON.stringify(payload, null, 2),
        ContentType: "application/json",
      })
    );
    return `s3://${this.bucket}/${key}`;
  }
}
