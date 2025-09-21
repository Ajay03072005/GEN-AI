const { Storage } = require('@google-cloud/storage');
const path = require('path');

class CloudStorageService {
  constructor() {
    this.storage = new Storage({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    });
    
    this.bucketName = process.env.GOOGLE_CLOUD_STORAGE_BUCKET;
    this.bucket = this.storage.bucket(this.bucketName);
  }

  /**
   * Upload file to Google Cloud Storage
   * @param {Buffer} fileBuffer - File buffer
   * @param {string} fileName - Name of the file
   * @param {string} mimeType - MIME type of the file
   * @param {string} folder - Folder path in bucket
   * @returns {Promise<Object>} Upload result with URL and path
   */
  async uploadFile(fileBuffer, fileName, mimeType, folder = 'documents') {
    try {
      const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filePath = `${folder}/${Date.now()}-${sanitizedFileName}`;
      const file = this.bucket.file(filePath);

      const stream = file.createWriteStream({
        metadata: {
          contentType: mimeType,
          cacheControl: 'public, max-age=31536000',
        },
        resumable: false,
      });

      return new Promise((resolve, reject) => {
        stream.on('error', (err) => {
          console.error('Upload error:', err);
          reject(new Error(`Upload failed: ${err.message}`));
        });

        stream.on('finish', async () => {
          try {
            // Make the file publicly readable (optional)
            // await file.makePublic();

            const publicUrl = `https://storage.googleapis.com/${this.bucketName}/${filePath}`;
            
            // Generate signed URL for secure access
            const [signedUrl] = await file.getSignedUrl({
              action: 'read',
              expires: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
            });

            resolve({
              success: true,
              publicUrl,
              signedUrl,
              filePath,
              fileName: sanitizedFileName,
              size: fileBuffer.length,
            });
          } catch (error) {
            reject(new Error(`Failed to generate URLs: ${error.message}`));
          }
        });

        stream.end(fileBuffer);
      });
    } catch (error) {
      throw new Error(`Cloud Storage upload failed: ${error.message}`);
    }
  }

  /**
   * Download file from Google Cloud Storage
   * @param {string} filePath - Path of the file in bucket
   * @returns {Promise<Buffer>} File buffer
   */
  async downloadFile(filePath) {
    try {
      const file = this.bucket.file(filePath);
      const [fileBuffer] = await file.download();
      return fileBuffer;
    } catch (error) {
      throw new Error(`Download failed: ${error.message}`);
    }
  }

  /**
   * Delete file from Google Cloud Storage
   * @param {string} filePath - Path of the file in bucket
   * @returns {Promise<boolean>} Success status
   */
  async deleteFile(filePath) {
    try {
      const file = this.bucket.file(filePath);
      await file.delete();
      return true;
    } catch (error) {
      console.error(`Delete failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Generate signed URL for file access
   * @param {string} filePath - Path of the file in bucket
   * @param {number} expiresIn - Expiration time in milliseconds
   * @returns {Promise<string>} Signed URL
   */
  async generateSignedUrl(filePath, expiresIn = 24 * 60 * 60 * 1000) {
    try {
      const file = this.bucket.file(filePath);
      const [signedUrl] = await file.getSignedUrl({
        action: 'read',
        expires: Date.now() + expiresIn,
      });
      return signedUrl;
    } catch (error) {
      throw new Error(`Failed to generate signed URL: ${error.message}`);
    }
  }

  /**
   * Check if file exists in bucket
   * @param {string} filePath - Path of the file in bucket
   * @returns {Promise<boolean>} File existence status
   */
  async fileExists(filePath) {
    try {
      const file = this.bucket.file(filePath);
      const [exists] = await file.exists();
      return exists;
    } catch (error) {
      console.error(`File existence check failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Get file metadata
   * @param {string} filePath - Path of the file in bucket
   * @returns {Promise<Object>} File metadata
   */
  async getFileMetadata(filePath) {
    try {
      const file = this.bucket.file(filePath);
      const [metadata] = await file.getMetadata();
      return {
        name: metadata.name,
        size: parseInt(metadata.size),
        contentType: metadata.contentType,
        created: new Date(metadata.timeCreated),
        updated: new Date(metadata.updated),
        etag: metadata.etag,
      };
    } catch (error) {
      throw new Error(`Failed to get file metadata: ${error.message}`);
    }
  }

  /**
   * List files in a directory
   * @param {string} prefix - Directory prefix
   * @param {number} maxResults - Maximum number of results
   * @returns {Promise<Array>} List of files
   */
  async listFiles(prefix = '', maxResults = 100) {
    try {
      const [files] = await this.bucket.getFiles({
        prefix,
        maxResults,
      });

      return files.map(file => ({
        name: file.name,
        size: file.metadata.size,
        contentType: file.metadata.contentType,
        created: new Date(file.metadata.timeCreated),
        updated: new Date(file.metadata.updated),
      }));
    } catch (error) {
      throw new Error(`Failed to list files: ${error.message}`);
    }
  }

  /**
   * Copy file to another location
   * @param {string} sourceFilePath - Source file path
   * @param {string} destinationFilePath - Destination file path
   * @returns {Promise<boolean>} Success status
   */
  async copyFile(sourceFilePath, destinationFilePath) {
    try {
      const sourceFile = this.bucket.file(sourceFilePath);
      const destinationFile = this.bucket.file(destinationFilePath);
      
      await sourceFile.copy(destinationFile);
      return true;
    } catch (error) {
      console.error(`File copy failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Move file to another location
   * @param {string} sourceFilePath - Source file path
   * @param {string} destinationFilePath - Destination file path
   * @returns {Promise<boolean>} Success status
   */
  async moveFile(sourceFilePath, destinationFilePath) {
    try {
      const sourceFile = this.bucket.file(sourceFilePath);
      const destinationFile = this.bucket.file(destinationFilePath);
      
      await sourceFile.move(destinationFile);
      return true;
    } catch (error) {
      console.error(`File move failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Get bucket statistics
   * @returns {Promise<Object>} Bucket statistics
   */
  async getBucketStats() {
    try {
      const [metadata] = await this.bucket.getMetadata();
      const [files] = await this.bucket.getFiles();
      
      const totalSize = files.reduce((sum, file) => {
        return sum + parseInt(file.metadata.size || 0);
      }, 0);

      return {
        name: metadata.name,
        location: metadata.location,
        storageClass: metadata.storageClass,
        fileCount: files.length,
        totalSize,
        totalSizeFormatted: this.formatBytes(totalSize),
        created: new Date(metadata.timeCreated),
      };
    } catch (error) {
      throw new Error(`Failed to get bucket stats: ${error.message}`);
    }
  }

  /**
   * Format bytes to human readable format
   * @param {number} bytes - Number of bytes
   * @returns {string} Formatted string
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

module.exports = CloudStorageService;