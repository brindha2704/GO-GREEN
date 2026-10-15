import { useState, useEffect, useRef } from 'react';
import { resolveProductImage } from '../../utils/imageHelper';
import { uploadCategoryImageApi } from '../../services/api';

function AdminCategoryModal({ show, onClose, onSave, category, isSaving }) {
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    image: '',
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState(null);
  const [formError, setFormError] = useState(null);

  const fileInputRef = useRef(null);

  // Initialize or reset form on category/show change
  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name || '',
        slug: category.slug || '',
        description: category.description || '',
        image: category.image || '',
      });
    } else {
      setFormData({
        name: '',
        slug: '',
        description: '',
        image: '',
      });
    }

    setSelectedFile(null);
    setFilePreview(null);
    setIsUploading(false);
    setUploadError(null);
    setUploadSuccessMsg(null);
    setFormError(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [category, show]);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (show) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow || '';
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [show]);

  // Clean up blob preview on unmount
  useEffect(() => {
    return () => {
      if (filePreview && filePreview.startsWith('blob:')) {
        URL.revokeObjectURL(filePreview);
      }
    };
  }, [filePreview]);

  // Handle ESC key to close modal
  useEffect(() => {
    if (!show) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving && !isUploading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [show, isSaving, isUploading, onClose]);

  if (!show) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      // Auto-generate slug when name changes if slug wasn't customized
      if (name === 'name' && (!category || !category.slug)) {
        updated.slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      }
      return updated;
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFormError(null);
    setUploadError(null);
    setUploadSuccessMsg(null);
    if (!file) return;

    // Supported formats: JPG, JPEG, PNG, WebP
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif', 'image/png', 'image/x-png', 'image/webp'];
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const allowedExts = ['jpg', 'jpeg', 'png', 'webp'];

    const mimeValid = file.type ? allowedMimes.includes(file.type.toLowerCase()) : false;
    const extValid = allowedExts.includes(ext);

    if (!mimeValid && !extValid) {
      const msg = 'Invalid format. Only JPG, PNG, and WebP images are allowed.';
      setUploadError(msg);
      setFormError(msg);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (filePreview && filePreview.startsWith('blob:')) {
      URL.revokeObjectURL(filePreview);
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setFilePreview(previewUrl);
  };

  const handleClearSelectedFile = () => {
    if (filePreview && filePreview.startsWith('blob:')) {
      URL.revokeObjectURL(filePreview);
    }
    setSelectedFile(null);
    setFilePreview(null);
    setUploadSuccessMsg(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = () => {
    handleClearSelectedFile();
    setFormData((prev) => ({
      ...prev,
      image: '',
    }));
  };

  const handleUploadImage = async () => {
    if (!selectedFile) {
      const msg = 'Please choose an image file from your computer first.';
      setUploadError(msg);
      setFormError(msg);
      return;
    }
    if (isUploading) return;

    setFormError(null);
    setUploadError(null);
    setUploadSuccessMsg(null);
    setIsUploading(true);

    try {
      const uploadRes = await uploadCategoryImageApi(selectedFile);
      if (!uploadRes || !uploadRes.imageUrl) {
        throw new Error('Upload succeeded but returned no image URL.');
      }

      setFormData((prev) => ({
        ...prev,
        image: uploadRes.imageUrl,
      }));

      if (filePreview && filePreview.startsWith('blob:')) {
        URL.revokeObjectURL(filePreview);
      }
      setFilePreview(resolveProductImage(uploadRes.imageUrl));
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setUploadSuccessMsg(`Image uploaded successfully! Saved as ${uploadRes.imageUrl}`);
    } catch (err) {
      console.error('Direct category image upload error:', err);
      const errMsg = err.message || 'Image upload failed. Please try again.';
      setUploadError(errMsg);
      setFormError(errMsg);
    } finally {
      setIsUploading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving || isUploading) return;
    setFormError(null);
    setUploadError(null);

    if (!formData.name.trim()) {
      setFormError('Category name is required.');
      return;
    }

    let finalImageUrl = formData.image;

    // If an image was selected from computer but not uploaded yet, auto-upload before saving
    if (selectedFile) {
      try {
        setIsUploading(true);
        const uploadRes = await uploadCategoryImageApi(selectedFile);
        if (!uploadRes || !uploadRes.imageUrl) {
          throw new Error('Image upload succeeded but returned no image URL.');
        }
        finalImageUrl = uploadRes.imageUrl;
      } catch (uploadErr) {
        const errMsg = uploadErr.message || 'Image upload failed. Please try again.';
        setUploadError(errMsg);
        setFormError(errMsg);
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    }

    const payload = {
      name: formData.name.trim(),
      slug: (formData.slug || '').trim() || formData.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      description: (formData.description || '').trim(),
      image: finalImageUrl ? finalImageUrl.trim() : null,
    };

    onSave(payload);
  };

  const hasImage = Boolean(filePreview || formData.image);

  return (
    <div
      className="admin-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving && !isUploading) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-cat-modal-title"
    >
      <div className="admin-modal-container">
        <div className="admin-modal-header bg-success text-white">
          <h5 id="admin-cat-modal-title" className="modal-title fw-bold mb-0 d-flex align-items-center">
            <i className="bi bi-tag-fill me-2"></i>
            {category ? 'Edit Category' : 'Add New Category'}
          </h5>
          <button
            type="button"
            className="btn-close btn-close-white"
            onClick={onClose}
            disabled={isSaving || isUploading}
            aria-label="Close"
          ></button>
        </div>

        <form onSubmit={handleSubmit} className="admin-modal-form">
          <div className="admin-modal-body p-4">
            {formError && (
              <div className="alert alert-danger py-2 small" role="alert">
                <i className="bi bi-exclamation-triangle-fill me-1"></i> {formError}
              </div>
            )}

            <div className="row g-3">
              {/* Category Name */}
              <div className="col-12 col-md-7">
                <label className="form-label fw-semibold small">Category Name *</label>
                <input
                  type="text"
                  className="form-control"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Coir Geo-Textiles"
                />
              </div>

              {/* Slug */}
              <div className="col-12 col-md-5">
                <label className="form-label fw-semibold small">URL Slug</label>
                <input
                  type="text"
                  className="form-control"
                  name="slug"
                  value={formData.slug}
                  onChange={handleChange}
                  placeholder="e.g. coir-geo-textiles"
                />
                <div className="form-text small">Used for URL filtering</div>
              </div>

              {/* Category Image - Upload from Computer */}
              <div className="col-12">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label fw-semibold small mb-0">
                    Category Image <span className="text-muted fw-normal">(Optional)</span>
                  </label>
                  {hasImage && (
                    <span className="badge bg-light text-muted border small">
                      {selectedFile ? 'Ready to upload' : 'Active image saved'}
                    </span>
                  )}
                </div>

                {uploadError && (
                  <div className="alert alert-danger py-2 small mb-2 d-flex align-items-center justify-content-between" role="alert">
                    <div>
                      <i className="bi bi-exclamation-triangle-fill me-2"></i>
                      {uploadError}
                    </div>
                    <button
                      type="button"
                      className="btn-close btn-close-sm"
                      onClick={() => setUploadError(null)}
                      aria-label="Close"
                    ></button>
                  </div>
                )}

                {uploadSuccessMsg && (
                  <div className="alert alert-success py-2 small mb-2 d-flex align-items-center justify-content-between" role="alert">
                    <div>
                      <i className="bi bi-check-circle-fill me-2"></i>
                      {uploadSuccessMsg}
                    </div>
                    <button
                      type="button"
                      className="btn-close btn-close-sm"
                      onClick={() => setUploadSuccessMsg(null)}
                      aria-label="Close"
                    ></button>
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  className="d-none"
                  onChange={handleFileChange}
                />

                <div className="card border bg-light p-3 rounded-3">
                  <div className="d-flex flex-column flex-sm-row gap-3 align-items-center">
                    {/* Image Preview Box */}
                    <div
                      className="border rounded-3 bg-white d-flex align-items-center justify-content-center overflow-hidden position-relative shadow-sm"
                      style={{ width: '100px', height: '100px', minWidth: '100px', flexShrink: 0 }}
                    >
                      {hasImage ? (
                        <img
                          src={filePreview || resolveProductImage(formData.image)}
                          alt="Category Preview"
                          className="w-100 h-100"
                          style={{ objectFit: 'cover' }}
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className="d-flex flex-column align-items-center justify-content-center text-muted p-2 text-center"
                        style={{ display: hasImage ? 'none' : 'flex' }}
                      >
                        <i className="bi bi-image fs-2 text-secondary opacity-75 mb-1"></i>
                        <span style={{ fontSize: '0.65rem' }}>No image</span>
                      </div>
                      {isUploading && (
                        <div
                          className="position-absolute top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center text-white"
                        >
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons & File Info */}
                    <div className="flex-grow-1 text-center text-sm-start">
                      <div className="d-flex flex-wrap gap-2 align-items-center mb-2 justify-content-center justify-content-sm-start">
                        <button
                          type="button"
                          className="btn btn-outline-success btn-sm fw-semibold"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isSaving || isUploading}
                        >
                          <i className="bi bi-folder2-open me-1"></i>
                          {hasImage ? 'Change Image' : 'Choose Image'}
                        </button>

                        {selectedFile && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm fw-semibold shadow-sm"
                            onClick={handleUploadImage}
                            disabled={isSaving || isUploading}
                          >
                            {isUploading ? (
                              <>
                                <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                                Uploading...
                              </>
                            ) : (
                              <>
                                <i className="bi bi-cloud-arrow-up-fill me-1"></i>
                                Upload Now
                              </>
                            )}
                          </button>
                        )}

                        {hasImage && (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={handleRemoveImage}
                            disabled={isSaving || isUploading}
                            title="Remove image from category"
                          >
                            <i className="bi bi-trash3 me-1"></i>
                            Remove Image
                          </button>
                        )}
                      </div>

                      {/* File Details / Help text */}
                      {selectedFile ? (
                        <div className="small text-dark">
                          <i className="bi bi-file-earmark-image me-1 text-success"></i>
                          <strong>{selectedFile.name}</strong> ({formatFileSize(selectedFile.size)})
                          <span className="badge bg-warning-subtle text-dark border ms-2">Pending save/upload</span>
                        </div>
                      ) : formData.image ? (
                        <div className="small text-muted text-truncate" style={{ maxWidth: '380px' }}>
                          <i className="bi bi-check2-circle text-success me-1"></i>
                          Saved image: <code>{formData.image}</code>
                        </div>
                      ) : (
                        <div className="small text-muted">
                          Supports JPG, PNG, and WebP images. Categories can be saved with or without an image.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="col-12">
                <label className="form-label fw-semibold small">Description</label>
                <textarea
                  className="form-control"
                  rows="3"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Eco-friendly description of this product line..."
                ></textarea>
              </div>
            </div>
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm px-3"
              onClick={onClose}
              disabled={isSaving || isUploading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-success btn-sm px-4 fw-semibold shadow-sm"
              disabled={isSaving || isUploading}
            >
              {isSaving || isUploading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                  {isUploading ? 'Uploading Image...' : 'Saving...'}
                </>
              ) : (
                'Save Category'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AdminCategoryModal;
