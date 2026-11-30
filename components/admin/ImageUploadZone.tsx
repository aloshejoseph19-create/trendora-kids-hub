"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, X, Star, Link as LinkIcon, AlertCircle, Loader2 } from "lucide-react";
import { uploadProductImageAction } from "@/app/admin/products/actions";

interface ImageUploadZoneProps {
  images: string[];
  onChange: (images: string[]) => void;
  maxImages?: number;
}

export const ImageUploadZone: React.FC<ImageUploadZoneProps> = ({
  images,
  onChange,
  maxImages = 6,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlField, setShowUrlField] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      setUploadError(`Maximum of ${maxImages} images allowed.`);
      return;
    }

    const filesArray = Array.from(files).slice(0, remainingSlots);
    setIsUploading(true);

    try {
      const uploadedUrls: string[] = [];

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/avif",
        "image/gif",
      ];
      const maxBytes = 5 * 1024 * 1024;

      for (const file of filesArray) {
        if (!allowedTypes.includes(file.type)) {
          setUploadError(
            `Skipped "${file.name}": Allowed formats are JPG, PNG, WEBP, AVIF, and GIF.`
          );
          continue;
        }
        if (file.size <= 0) {
          setUploadError(`Skipped "${file.name}": File is empty.`);
          continue;
        }
        if (file.size > maxBytes) {
          setUploadError(`Skipped "${file.name}": File exceeds 5MB upload limit.`);
          continue;
        }

        const formData = new FormData();
        formData.append("file", file);

        const res = await uploadProductImageAction(formData);
        if (res.success && res.data?.url) {
          uploadedUrls.push(res.data.url);
        } else {
          setUploadError(res.error || `Failed to upload "${file.name}".`);
        }
      }

      if (uploadedUrls.length > 0) {
        onChange([...images, ...uploadedUrls]);
      }
    } catch (err: any) {
      setUploadError(err.message || "An unexpected error occurred during image upload.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    const trimmed = urlInput.trim();
    if (!trimmed) return;

    if (trimmed.startsWith("data:image/")) {
      setUploadError("Base64 image data is not allowed. Please enter a public image URL or upload a file.");
      return;
    }

    if (!/^(\/|https?:\/\/)/i.test(trimmed)) {
      setUploadError("Image URL must start with https://, http://, or a relative / path.");
      return;
    }

    if (images.length >= maxImages) {
      setUploadError(`Maximum of ${maxImages} images allowed.`);
      return;
    }

    onChange([...images, trimmed]);
    setUrlInput("");
    setShowUrlField(false);
  };

  const handleRemove = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    onChange(updated);
  };

  const handleSetPrimary = (index: number) => {
    if (index === 0) return;
    const item = images[index];
    const filtered = images.filter((_, i) => i !== index);
    onChange([item, ...filtered]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
          Product Images ({images.length}/{maxImages})
        </label>
        <button
          type="button"
          onClick={() => setShowUrlField(!showUrlField)}
          className="text-xs text-brand-blue hover:underline flex items-center gap-1 font-medium"
        >
          <LinkIcon className="w-3 h-3" />
          {showUrlField ? "Hide URL Input" : "Add via Image URL"}
        </button>
      </div>

      {uploadError && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {showUrlField && (
        <div className="flex flex-col sm:flex-row gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs">
          <input
            type="text"
            placeholder="https://example.com/image.jpg or /products/dress.jpg"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl(e);
              }
            }}
            className="flex-1 min-w-0 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-3 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-medium shrink-0"
          >
            Add URL
          </button>
        </div>
      )}

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-4 sm:p-6 text-center cursor-pointer transition-all duration-200 ${
          isDragging
            ? "border-brand-blue bg-blue-50/50"
            : isUploading
            ? "border-slate-300 bg-slate-50 cursor-wait"
            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          multiple
          className="hidden"
          disabled={isUploading}
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-2">
          {isUploading ? (
            <Loader2 className="w-6 h-6 text-brand-blue animate-spin" />
          ) : (
            <UploadCloud className="w-6 h-6 text-slate-600" />
          )}
        </div>
        <p className="text-xs font-semibold text-slate-800">
          {isUploading ? "Uploading image to Supabase Storage..." : "Click to upload or drag & drop product images"}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          JPEG, PNG, WebP, or AVIF (max 5MB each). Stored in Supabase bucket <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700">product-images</code>
        </p>
      </div>

      {/* Image Preview Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 sm:gap-3 pt-2">
          {images.map((img, idx) => (
            <div
              key={idx}
              className={`group relative aspect-square rounded-xl overflow-hidden border bg-slate-50 shadow-sm transition-all ${
                idx === 0
                  ? "border-emerald-500 ring-2 ring-emerald-500/20"
                  : "border-slate-200"
              }`}
            >
              <img
                src={img}
                alt={`Product image ${idx + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/logo.png";
                }}
              />

              {/* Cover Badge */}
              {idx === 0 && (
                <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-bold uppercase tracking-wider shadow-xs">
                  Cover
                </div>
              )}

              {/* Action Controls (Visible on touchscreens, hover-revealed on desktop) */}
              <div className="absolute inset-x-0 bottom-0 md:inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/25 to-transparent md:bg-slate-900/60 md:bg-none opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1.5 md:p-1">
                {idx !== 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetPrimary(idx);
                    }}
                    title="Make Cover Image"
                    className="p-1.5 md:p-1 rounded-lg bg-white/95 text-slate-700 hover:text-amber-600 hover:bg-white shadow-xs transition-colors"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(idx);
                  }}
                  title="Remove image"
                  className="p-1.5 md:p-1 rounded-lg bg-white/95 text-slate-700 hover:text-rose-600 hover:bg-white shadow-xs transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
