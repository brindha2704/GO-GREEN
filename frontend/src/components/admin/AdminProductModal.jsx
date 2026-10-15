import { useState, useEffect, useRef } from 'react';
import { resolveProductImage } from '../../utils/imageHelper';
import { uploadProductImagesApi } from '../../services/api';

function AdminProductModal({ show, onClose, onSave, product, categories = [], isSaving }) {
  const [formData, setFormData] = useState({
    name: '',
    categoryId: 1,
    price: '',
    oldPrice: '',
    discount: '',
    inStock: true,
    stockQuantity: 50,
    size: 'Standard',
    material: 'Natural Coir Fiber',
    image: '',
    shortDescription: '',
    description: '',
    isFeatured: false,
  });

  const [variants, setVariants] = useState([]);
  const [formError, setFormError] = useState(null);

  // Multi-image list (up to 5 items)
  // Each item: { id, type: 'saved'|'local'|'uploaded', url, file, previewUrl, name, size }
  const [imageItems, setImageItems] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [sessionUploadedUrls, setSessionUploadedUrls] = useState([]);
  const [imageTab, setImageTab] = useState('upload'); // 'upload' or 'url'
  const [urlInputValue, setUrlInputValue] = useState('');
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const replacingIndexRef = useRef(null);
  const imageItemsRef = useRef([]);
  const prevShowRef = useRef(false);
  const prevProductIdRef = useRef(null);

  useEffect(() => {
    imageItemsRef.current = imageItems;
  }, [imageItems]);

  useEffect(() => {
    if (!show) {
      prevShowRef.current = false;
      return;
    }

    const currentProductId = product?.id || 'new';
    const justOpened = !prevShowRef.current;
    const productChanged = prevProductIdRef.current !== currentProductId;

    if (justOpened || productChanged) {
      prevShowRef.current = true;
      prevProductIdRef.current = currentProductId;

      if (product) {
        setFormData({
          name: product.name || '',
          categoryId: product.categoryId || (categories[0]?.id || 1),
          price: product.price !== undefined ? product.price : '',
          oldPrice: product.oldPrice !== undefined && product.oldPrice !== null ? product.oldPrice : '',
          discount: product.discount || '',
          inStock: product.inStock !== undefined ? product.inStock : true,
          stockQuantity: product.stockQuantity !== undefined ? product.stockQuantity : 50,
          size: product.size || 'Standard',
          material: product.material || 'Natural Coir Fiber',
          image: product.image || '',
          shortDescription: product.shortDescription || '',
          description: product.description || '',
          isFeatured: Boolean(product.isFeatured),
        });

        if (Array.isArray(product.variants) && product.variants.length > 0) {
          setVariants(
            product.variants.map((v) => ({
              id: v.id,
              size: v.size || '',
              price: v.price !== undefined ? v.price : '',
              oldPrice: v.oldPrice !== undefined && v.oldPrice !== null ? v.oldPrice : '',
              discount: v.discount || '',
              stockQuantity: v.stockQuantity !== undefined ? v.stockQuantity : 50,
              isActive: v.isActive !== undefined ? v.isActive : true,
            }))
          );
        } else {
          setVariants([]);
        }
      } else {
        setFormData({
          name: '',
          categoryId: categories[0]?.id || 1,
          price: '',
          oldPrice: '',
          discount: '',
          inStock: true,
          stockQuantity: 50,
          size: 'Standard',
          material: 'Natural Coir Fiber',
          image: '',
          shortDescription: '',
          description: '',
          isFeatured: false,
        });
        setVariants([]);
      }

      // Initialize image items from product (max 5)
      const initialImages = [];
      if (product) {
        const rawList = Array.isArray(product.images) && product.images.length > 0
          ? product.images
          : (product.image ? [product.image] : []);
        const uniqueRaw = Array.from(new Set(rawList.filter(Boolean))).slice(0, 5);
        uniqueRaw.forEach((urlStr, idx) => {
          initialImages.push({
            id: `saved-${idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'saved',
            url: urlStr,
            file: null,
            previewUrl: resolveProductImage(urlStr),
            name: urlStr.split('/').pop() || `Image ${idx + 1}`,
            size: null,
          });
        });
      }

      // Clean up previous blob URLs and reset image states
      imageItemsRef.current.forEach((it) => {
        if (it.previewUrl && it.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(it.previewUrl);
        }
      });
      setImageItems(initialImages);
      setIsUploading(false);
      setImageTab('upload');
      setUploadSuccessMsg(null);
      setUploadError(null);
      setSessionUploadedUrls([]);
      setUrlInputValue('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      setFormError(null);
    }
  }, [show, product, categories]);

  // Clean up object URLs when component unmounts
  useEffect(() => {
    return () => {
      imageItemsRef.current.forEach((it) => {
        if (it.previewUrl && it.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(it.previewUrl);
        }
      });
    };
  }, []);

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
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleMultiFileSelect = (e) => {
    const chosenFiles = Array.from(e.target.files || []);
    setFormError(null);
    setUploadError(null);
    setUploadSuccessMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (chosenFiles.length === 0) return;

    const currentCount = imageItems.length;
    if (currentCount + chosenFiles.length > 5) {
      const remainingSlots = Math.max(0, 5 - currentCount);
      const msg = `Maximum 5 images allowed per product. You currently have ${currentCount} image(s) and selected ${chosenFiles.length}. You can only add ${remainingSlots} more.`;
      setUploadError(msg);
      setFormError(msg);
      return;
    }

    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif', 'image/png', 'image/x-png', 'image/webp'];
    const allowedExts = ['jpg', 'jpeg', 'png', 'webp'];

    for (const f of chosenFiles) {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      const mimeValid = f.type ? allowedMimes.includes(f.type.toLowerCase()) : false;
      const extValid = allowedExts.includes(ext);
      if (!mimeValid && !extValid) {
        const msg = `File "${f.name}" has an invalid format. Only JPG, PNG, and WebP images are allowed.`;
        setUploadError(msg);
        setFormError(msg);
        return;
      }
    }

    const newItems = chosenFiles.map((file, idx) => ({
      id: `local-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'local',
      file,
      url: null,
      previewUrl: URL.createObjectURL(file),
      name: file.name,
      size: file.size,
    }));

    setImageItems((prev) => [...prev, ...newItems]);
  };

  const handleRemoveImageItem = (index) => {
    setUploadError(null);
    setUploadSuccessMsg(null);
    setImageItems((prev) => {
      const target = prev[index];
      if (target && target.previewUrl && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleSetPrimary = (index) => {
    if (index === 0) return;
    setImageItems((prev) => {
      const copy = [...prev];
      const [selected] = copy.splice(index, 1);
      copy.unshift(selected);
      return copy;
    });
  };

  const handleTriggerReplace = (index) => {
    replacingIndexRef.current = index;
    if (replaceInputRef.current) {
      replaceInputRef.current.value = '';
      replaceInputRef.current.click();
    }
  };

  const handleReplaceFileSelected = (e) => {
    const file = e.target.files?.[0];
    const targetIdx = replacingIndexRef.current;
    if (replaceInputRef.current) {
      replaceInputRef.current.value = '';
    }
    if (!file || targetIdx === null || targetIdx === undefined) return;

    setFormError(null);
    setUploadError(null);
    setUploadSuccessMsg(null);

    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif', 'image/png', 'image/x-png', 'image/webp'];
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const allowedExts = ['jpg', 'jpeg', 'png', 'webp'];
    const mimeValid = file.type ? allowedMimes.includes(file.type.toLowerCase()) : false;
    const extValid = allowedExts.includes(ext);

    if (!mimeValid && !extValid) {
      const msg = `File "${file.name}" has an invalid format. Only JPG, PNG, and WebP images are allowed.`;
      setUploadError(msg);
      setFormError(msg);
      return;
    }

    setImageItems((prev) => {
      const copy = [...prev];
      if (copy[targetIdx] && copy[targetIdx].previewUrl && copy[targetIdx].previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(copy[targetIdx].previewUrl);
      }
      copy[targetIdx] = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'local',
        file,
        url: null,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
      };
      return copy;
    });
  };

  const handleAddDirectUrl = () => {
    const trimmed = urlInputValue.trim();
    if (!trimmed) return;
    if (imageItems.length >= 5) {
      const msg = 'Maximum limit of 5 images reached per product.';
      setUploadError(msg);
      setFormError(msg);
      return;
    }

    setImageItems((prev) => [
      ...prev,
      {
        id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'saved',
        url: trimmed,
        file: null,
        previewUrl: resolveProductImage(trimmed),
        name: trimmed.split('/').pop() || 'Direct Image URL',
        size: null,
      },
    ]);
    setUrlInputValue('');
    setUploadError(null);
  };

  const handleUploadAllPending = async () => {
    const pendingIndices = [];
    const pendingFiles = [];
    imageItems.forEach((it, idx) => {
      if (it.type === 'local' && it.file) {
        pendingIndices.push(idx);
        pendingFiles.push(it.file);
      }
    });

    if (pendingFiles.length === 0) {
      setUploadError('No pending image files to upload.');
      return;
    }
    if (isUploading) return;

    setFormError(null);
    setUploadError(null);
    setUploadSuccessMsg(null);
    setIsUploading(true);

    try {
      const res = await uploadProductImagesApi(pendingFiles);
      const returnedUrls = res.imageUrls || [res.imageUrl];
      setImageItems((prev) => {
        const copy = [...prev];
        pendingIndices.forEach((pos, i) => {
          const u = returnedUrls[i];
          if (copy[pos].previewUrl && copy[pos].previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(copy[pos].previewUrl);
          }
          copy[pos] = {
            ...copy[pos],
            type: 'uploaded',
            url: u,
            file: null,
            previewUrl: resolveProductImage(u),
          };
        });
        return copy;
      });
      setSessionUploadedUrls((prev) => [...prev, ...returnedUrls]);
      setUploadSuccessMsg(`${returnedUrls.length} image(s) uploaded successfully!`);
    } catch (err) {
      console.error('Image upload error:', err);
      const msg = err.message || 'Image upload failed. Please try again.';
      setUploadError(msg);
      setFormError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: undefined,
        size: '',
        price: formData.price || '',
        oldPrice: formData.oldPrice || '',
        discount: formData.discount || '',
        stockQuantity: 50,
        isActive: true,
      },
    ]);
  };

  const handleVariantChange = (index, field, value) => {
    setVariants((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveVariant = (index) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving || isUploading) return;
    setFormError(null);

    if (!formData.name.trim()) {
      setFormError('Product name is required.');
      return;
    }

    // Validate variants if present
    if (variants.length > 0) {
      const sizeNames = [];
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        const trimmedSize = (v.size || '').trim();
        if (!trimmedSize) {
          setFormError(`Variant #${i + 1}: Size name is required.`);
          return;
        }
        if (v.price === '' || isNaN(Number(v.price)) || Number(v.price) < 0) {
          setFormError(`Variant "${trimmedSize}": Price must be a valid non-negative number.`);
          return;
        }
        if (v.stockQuantity !== '' && (isNaN(Number(v.stockQuantity)) || Number(v.stockQuantity) < 0)) {
          setFormError(`Variant "${trimmedSize}": Stock quantity cannot be negative.`);
          return;
        }
        if (sizeNames.includes(trimmedSize.toLowerCase())) {
          setFormError(`Duplicate size "${trimmedSize}" detected. Each variant must have a unique size name.`);
          return;
        }
        sizeNames.push(trimmedSize.toLowerCase());
      }
    } else {
      if (formData.price === '' || isNaN(Number(formData.price)) || Number(formData.price) < 0) {
        setFormError('A valid positive product price is required.');
        return;
      }
      if (formData.stockQuantity !== '' && formData.stockQuantity !== undefined && (isNaN(Number(formData.stockQuantity)) || Number(formData.stockQuantity) < 0)) {
        setFormError('Stock quantity cannot be negative.');
        return;
      }
    }

    if (imageItems.length === 0) {
      setFormError('Product image is required. Please upload or add at least one image (up to 5).');
      return;
    }

    let currentItems = [...imageItems];
    const pendingIndices = [];
    const pendingFiles = [];
    currentItems.forEach((it, idx) => {
      if (it.type === 'local' && it.file) {
        pendingIndices.push(idx);
        pendingFiles.push(it.file);
      }
    });

    let newlyUploaded = [...sessionUploadedUrls];

    if (pendingFiles.length > 0) {
      try {
        setIsUploading(true);
        const res = await uploadProductImagesApi(pendingFiles);
        const returnedUrls = res.imageUrls || [res.imageUrl];
        pendingIndices.forEach((pos, i) => {
          const u = returnedUrls[i];
          currentItems[pos] = {
            ...currentItems[pos],
            type: 'uploaded',
            url: u,
            file: null,
            previewUrl: resolveProductImage(u),
          };
        });
        newlyUploaded = [...newlyUploaded, ...returnedUrls];
        setImageItems(currentItems);
        setSessionUploadedUrls(newlyUploaded);
        setUploadSuccessMsg(`${returnedUrls.length} image(s) uploaded successfully!`);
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

    const finalImageUrls = currentItems.map((it) => it.url).filter(Boolean);
    if (finalImageUrls.length === 0) {
      setFormError('Product image is required. Please upload or add at least one image.');
      return;
    }
    const primaryImageUrl = finalImageUrls[0];

    const minVariantPrice = variants.length > 0
      ? Math.min(...variants.map((v) => Number(v.price)))
      : Number(formData.price);

    const totalVariantStock = variants.length > 0
      ? variants.reduce((sum, v) => sum + (parseInt(v.stockQuantity, 10) || 0), 0)
      : (parseInt(formData.stockQuantity, 10) || 0);

    const payload = {
      ...formData,
      image: primaryImageUrl,
      images: finalImageUrls.slice(0, 5),
      categoryId: parseInt(formData.categoryId, 10),
      price: minVariantPrice,
      oldPrice: formData.oldPrice !== '' ? Number(formData.oldPrice) : null,
      stockQuantity: totalVariantStock,
      inStock: totalVariantStock > 0 ? Boolean(formData.inStock) : false,
      isFeatured: Boolean(formData.isFeatured),
      variants: variants.map((v) => ({
        id: v.id,
        size: v.size.trim(),
        price: Number(v.price),
        oldPrice: v.oldPrice !== '' && v.oldPrice !== null && v.oldPrice !== undefined ? Number(v.oldPrice) : null,
        discount: v.discount ? v.discount.trim() : null,
        stockQuantity: parseInt(v.stockQuantity, 10) || 0,
        isActive: v.isActive !== undefined ? Boolean(v.isActive) : true,
      })),
    };

    onSave(payload, newlyUploaded);
  };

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
      aria-labelledby="admin-modal-title"
    >
      <div className="admin-modal-container">
        <div className="admin-modal-header bg-success text-white">
          <h5 id="admin-modal-title" className="modal-title fw-bold mb-0 d-flex align-items-center">
            <i className="bi bi-box-seam me-2"></i>
            {product ? 'Edit Product' : 'Add New Product'}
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
              {/* Product Name */}
              <div className="col-12 col-md-8">
                <label className="form-label fw-semibold small">Product Name *</label>
                <input
                  type="text"
                  className="form-control"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Premium Natural Coir Mat"
                />
              </div>

              {/* Category */}
              <div className="col-12 col-md-4">
                <label className="form-label fw-semibold small">Category *</label>
                <select
                  className="form-select"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Base Price */}
              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold small d-flex justify-content-between">
                  <span>Base Price (₹) *</span>
                  {variants.length > 0 && <span className="badge bg-secondary-subtle text-secondary small">From variants</span>}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-control"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  required={variants.length === 0}
                  placeholder="450.00"
                />
              </div>

              {/* Old Price */}
              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold small">Old Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-control"
                  name="oldPrice"
                  value={formData.oldPrice}
                  onChange={handleChange}
                  placeholder="599.00"
                />
              </div>

              {/* Discount Tag */}
              <div className="col-12 col-md-4">
                <label className="form-label fw-semibold small">Discount Tag</label>
                <input
                  type="text"
                  className="form-control"
                  name="discount"
                  value={formData.discount}
                  onChange={handleChange}
                  placeholder="e.g. 25% OFF"
                />
              </div>

              {/* Stock Toggle */}
              <div className="col-12 col-md-4">
                <label className="form-label fw-semibold small d-block">Inventory Status</label>
                <div className="form-check form-switch pt-1">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    role="switch"
                    id="inStockSwitch"
                    name="inStock"
                    checked={formData.inStock}
                    onChange={handleChange}
                  />
                  <label className="form-check-label" htmlFor="inStockSwitch">
                    {formData.inStock ? (
                      <span className="text-success fw-semibold">In Stock</span>
                    ) : (
                      <span className="text-danger fw-semibold">Out of Stock</span>
                    )}
                  </label>
                </div>
              </div>

              {/* Stock Quantity */}
              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold small d-flex justify-content-between">
                  <span>Stock Quantity</span>
                  {variants.length > 0 && <span className="badge bg-secondary-subtle text-secondary small">Auto sum</span>}
                </label>
                <input
                  type="number"
                  min="0"
                  className="form-control"
                  name="stockQuantity"
                  value={formData.stockQuantity}
                  onChange={handleChange}
                  placeholder="50"
                  disabled={variants.length > 0}
                />
              </div>

              {/* Default Size */}
              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold small">Default Dimension</label>
                <input
                  type="text"
                  className="form-control"
                  name="size"
                  value={formData.size}
                  onChange={handleChange}
                  placeholder="e.g. Standard, 45x75 cm"
                />
              </div>

              {/* Material */}
              <div className="col-12 col-md-4">
                <label className="form-label fw-semibold small">Material</label>
                <input
                  type="text"
                  className="form-control"
                  name="material"
                  value={formData.material}
                  onChange={handleChange}
                  placeholder="Natural Coir Fiber"
                />
              </div>

              {/* Home Page Showcase Toggle */}
              <div className="col-12 col-md-4">
                <label className="form-label fw-semibold small d-block">Home Page Showcase</label>
                <div className="form-check form-switch pt-1">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    role="switch"
                    id="isFeaturedSwitch"
                    name="isFeatured"
                    checked={formData.isFeatured}
                    onChange={handleChange}
                  />
                  <label className="form-check-label" htmlFor="isFeaturedSwitch">
                    {formData.isFeatured ? (
                      <span className="text-warning-emphasis fw-semibold">⭐ Featured Pick</span>
                    ) : (
                      <span className="text-muted">Standard Catalog</span>
                    )}
                  </label>
                </div>
              </div>

              {/* Size Variants & Size-Wise Pricing Section */}
              <div className="col-12">
                <div className="card border shadow-none bg-light-subtle rounded-3 p-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div>
                      <h6 className="fw-bold mb-0 text-dark d-flex align-items-center">
                        <i className="bi bi-tags me-2 text-success"></i>
                        Size Variants & Specific Pricing
                      </h6>
                      <span className="text-muted small">
                        Define distinct sizes with individual prices, MRPs, discounts, and inventory counts.
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold"
                      onClick={handleAddVariant}
                    >
                      <i className="bi bi-plus-circle me-1"></i> Add Size
                    </button>
                  </div>

                  {variants.length === 0 ? (
                    <div className="text-center py-3 text-muted small bg-white rounded border border-dashed">
                      <i className="bi bi-arrows-expand d-block fs-4 text-muted mb-1"></i>
                      No size variants added. Product will use single standard price (₹{formData.price || '0'}).
                      <div className="mt-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-light border rounded-pill px-3"
                          onClick={handleAddVariant}
                        >
                          + Enable Size Variants
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="table-responsive bg-white rounded border">
                      <table className="table table-sm align-middle mb-0 small">
                        <thead className="table-light text-muted">
                          <tr>
                            <th style={{ minWidth: '130px' }}>Size / Dimension *</th>
                            <th style={{ minWidth: '100px' }}>Price (₹) *</th>
                            <th style={{ minWidth: '100px' }}>Old / MRP (₹)</th>
                            <th style={{ minWidth: '100px' }}>Discount</th>
                            <th style={{ minWidth: '90px' }}>Stock Units</th>
                            <th style={{ width: '40px' }}></th>
                          </tr>
                        </thead>
                        <tbody>
                          {variants.map((v, idx) => (
                            <tr key={idx}>
                              <td>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  value={v.size}
                                  onChange={(e) => handleVariantChange(idx, 'size', e.target.value)}
                                  placeholder="e.g. Small, Medium"
                                  required
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  className="form-control form-control-sm"
                                  value={v.price}
                                  onChange={(e) => handleVariantChange(idx, 'price', e.target.value)}
                                  placeholder="299"
                                  required
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  className="form-control form-control-sm"
                                  value={v.oldPrice || ''}
                                  onChange={(e) => handleVariantChange(idx, 'oldPrice', e.target.value)}
                                  placeholder="399"
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  value={v.discount || ''}
                                  onChange={(e) => handleVariantChange(idx, 'discount', e.target.value)}
                                  placeholder="25% OFF"
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  className="form-control form-control-sm"
                                  value={v.stockQuantity}
                                  onChange={(e) => handleVariantChange(idx, 'stockQuantity', e.target.value)}
                                  placeholder="40"
                                />
                              </td>
                              <td className="text-center">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-link text-danger p-0"
                                  onClick={() => handleRemoveVariant(idx)}
                                  title="Remove size variant"
                                  aria-label="Remove size variant"
                                >
                                  <i className="bi bi-trash"></i>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Product Images (Up to 5 images) */}
              <div className="col-12">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <label className="form-label fw-semibold small mb-0">
                      Product Images <span className="text-danger">*</span>
                    </label>
                    <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 fw-semibold" style={{ fontSize: '0.75rem' }}>
                      {imageItems.length}/5 images {imageItems.length === 5 ? '(Full)' : 'uploaded'}
                    </span>
                  </div>
                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn btn-sm ${imageTab === 'upload' ? 'btn-success text-white' : 'btn-outline-secondary'}`}
                      style={{ fontSize: '0.78rem', padding: '2px 10px' }}
                      onClick={() => setImageTab('upload')}
                    >
                      <i className="bi bi-cloud-arrow-up me-1"></i> Upload from Computer
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${imageTab === 'url' ? 'btn-success text-white' : 'btn-outline-secondary'}`}
                      style={{ fontSize: '0.78rem', padding: '2px 10px' }}
                      onClick={() => setImageTab('url')}
                    >
                      <i className="bi bi-link-45deg me-1"></i> Direct Image URL
                    </button>
                  </div>
                </div>

                <div className="p-3 border rounded bg-light">
                  {/* Previews Grid: up to 5 image cards */}
                  <div className="mb-3">
                    <div className="d-flex flex-wrap gap-3 align-items-start">
                      {imageItems.map((item, idx) => {
                        const isPrimary = idx === 0;
                        return (
                          <div
                            key={item.id || idx}
                            className={`border rounded p-1 bg-white shadow-sm position-relative d-flex flex-column align-items-center ${isPrimary ? 'border-success border-2' : ''}`}
                            style={{ width: '115px' }}
                          >
                            {/* Primary Badge */}
                            {isPrimary && (
                              <span
                                className="badge bg-success position-absolute top-0 start-0 m-1 shadow-sm"
                                style={{ fontSize: '0.62rem', zIndex: 2 }}
                              >
                                <i className="bi bi-star-fill me-1"></i>Main
                              </span>
                            )}

                            {/* Remove button */}
                            <button
                              type="button"
                              className="btn btn-danger btn-sm p-0 position-absolute top-0 end-0 m-1 rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                              style={{ width: '22px', height: '22px', zIndex: 2 }}
                              onClick={() => handleRemoveImageItem(idx)}
                              disabled={isSaving || isUploading}
                              title="Remove this image"
                              aria-label="Remove image"
                            >
                              <i className="bi bi-x fs-6"></i>
                            </button>

                            {/* Image Thumbnail */}
                            <div
                              className="rounded overflow-hidden bg-light d-flex align-items-center justify-content-center"
                              style={{ width: '105px', height: '105px' }}
                            >
                              <img
                                src={item.previewUrl || resolveProductImage(item.url)}
                                alt={`Product preview ${idx + 1}`}
                                className="w-100 h-100"
                                style={{ objectFit: 'cover', display: 'block' }}
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = resolveProductImage(null);
                                }}
                              />
                            </div>

                            {/* Status label */}
                            <div className="w-100 text-center px-1 mt-1">
                              <span
                                className={`badge text-truncate d-block w-100 ${item.type === 'local' ? 'bg-warning-subtle text-dark border' : 'bg-light text-muted border'}`}
                                style={{ fontSize: '0.62rem' }}
                                title={item.name}
                              >
                                {item.type === 'local' ? 'Pending Upload' : 'Saved'}
                              </span>
                            </div>

                            {/* Action Buttons: Set Primary / Replace */}
                            <div className="w-100 d-flex justify-content-between align-items-center gap-1 mt-1">
                              {!isPrimary ? (
                                <button
                                  type="button"
                                  className="btn btn-light btn-sm p-0 px-1 border flex-grow-1"
                                  style={{ fontSize: '0.65rem' }}
                                  onClick={() => handleSetPrimary(idx)}
                                  disabled={isSaving || isUploading}
                                  title="Make this the primary product image"
                                >
                                  Set Main
                                </button>
                              ) : (
                                <span className="small text-muted flex-grow-1 text-center" style={{ fontSize: '0.65rem' }}>
                                  Primary
                                </span>
                              )}

                              <button
                                type="button"
                                className="btn btn-light btn-sm p-0 px-1 border"
                                style={{ fontSize: '0.65rem' }}
                                onClick={() => handleTriggerReplace(idx)}
                                disabled={isSaving || isUploading}
                                title="Replace with a different image file"
                              >
                                <i className="bi bi-arrow-repeat"></i>
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {/* Empty state when no images selected */}
                      {imageItems.length === 0 && (
                        <div className="w-100 text-center py-4 bg-white rounded border border-dashed">
                          <i className="bi bi-images text-muted fs-2 d-block mb-1"></i>
                          <p className="text-muted small mb-0">No images added yet. Add up to 5 product images.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Hidden Replace Input */}
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    style={{ display: 'none' }}
                    onChange={handleReplaceFileSelected}
                  />

                  {/* Upload from Computer Tab Controls */}
                  {imageTab === 'upload' ? (
                    <div>
                      {imageItems.length < 5 ? (
                        <>
                          <div className="d-flex align-items-center gap-2">
                            <input
                              ref={fileInputRef}
                              type="file"
                              id="adminProductFileInput"
                              multiple
                              className="form-control form-control-sm"
                              accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                              onChange={handleMultiFileSelect}
                              disabled={isSaving || isUploading}
                            />
                          </div>
                          <div className="d-flex justify-content-between align-items-center mt-1">
                            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                              <i className="bi bi-info-circle me-1"></i>
                              Select multiple files or add one by one (Max 5 images • JPG, PNG, WebP • No fixed file size limit)
                            </small>
                            <span className="small text-muted" style={{ fontSize: '0.72rem' }}>
                              {5 - imageItems.length} slot(s) available
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="alert alert-secondary py-2 px-3 small mb-0 d-flex align-items-center">
                          <i className="bi bi-check2-all text-success me-2 fs-5"></i>
                          <span>Maximum limit of 5 images reached. Remove an image if you wish to select or upload a different one.</span>
                        </div>
                      )}

                      {/* Pending Upload Banner */}
                      {imageItems.some((it) => it.type === 'local') && (
                        <div className="alert alert-info py-2 px-3 mt-2 mb-0 small d-flex flex-wrap align-items-center justify-content-between gap-2 shadow-sm border-info-subtle">
                          <span className="me-2">
                            <i className="bi bi-cloud-arrow-up-fill me-1 text-primary"></i>
                            <strong>{imageItems.filter((it) => it.type === 'local').length}</strong> image(s) ready to upload to server.
                          </span>
                          <button
                            type="button"
                            className="btn btn-success btn-sm py-1 px-3 fw-semibold shadow-sm"
                            style={{ fontSize: '0.8rem' }}
                            onClick={handleUploadAllPending}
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
                        </div>
                      )}

                      {uploadError && (
                        <div className="alert alert-danger py-2 px-3 mt-2 mb-0 small d-flex align-items-center shadow-sm">
                          <i className="bi bi-exclamation-triangle-fill text-danger me-2 flex-shrink-0"></i>
                          <span>{uploadError}</span>
                        </div>
                      )}
                      {uploadSuccessMsg && (
                        <div className="alert alert-success py-2 px-3 mt-2 mb-0 small d-flex align-items-center shadow-sm">
                          <i className="bi bi-check-circle-fill text-success me-2 flex-shrink-0"></i>
                          <span>{uploadSuccessMsg}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="form-label small text-muted mb-1" style={{ fontSize: '0.75rem' }}>
                        Image URL or Server Path
                      </label>
                      <div className="input-group input-group-sm mb-2">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={urlInputValue}
                          onChange={(e) => setUrlInputValue(e.target.value)}
                          placeholder="https://example.com/image.jpg or /uploads/products/..."
                          disabled={isSaving || isUploading || imageItems.length >= 5}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddDirectUrl();
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-success"
                          onClick={handleAddDirectUrl}
                          disabled={isSaving || isUploading || !urlInputValue.trim() || imageItems.length >= 5}
                        >
                          <i className="bi bi-plus-circle me-1"></i> Add to Gallery
                        </button>
                      </div>
                      <div className="d-flex justify-content-between align-items-center">
                        <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                          <i className="bi bi-info-circle me-1"></i>
                          Paste a direct image URL (HTTP/HTTPS) or existing server path (e.g. <code>/uploads/products/...</code>).
                        </small>
                        <span className="small text-muted" style={{ fontSize: '0.72rem' }}>
                          {Math.max(0, 5 - imageItems.length)} slot(s) available
                        </span>
                      </div>
                      {uploadError && (
                        <div className="alert alert-danger py-2 px-3 mt-2 mb-0 small d-flex align-items-center shadow-sm">
                          <i className="bi bi-exclamation-triangle-fill text-danger me-2 flex-shrink-0"></i>
                          <span>{uploadError}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Short Description */}
              <div className="col-12">
                <label className="form-label fw-semibold small">Short Summary</label>
                <input
                  type="text"
                  className="form-control"
                  name="shortDescription"
                  value={formData.shortDescription}
                  onChange={handleChange}
                  placeholder="Brief 1-line product feature summary"
                />
              </div>

              {/* Description */}
              <div className="col-12">
                <label className="form-label fw-semibold small">Full Description</label>
                <textarea
                  className="form-control"
                  rows="3"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Detailed eco-friendly product description..."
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
              {isUploading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                  Uploading Image...
                </>
              ) : isSaving ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                  Saving Product...
                </>
              ) : (
                'Save Product'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AdminProductModal;
