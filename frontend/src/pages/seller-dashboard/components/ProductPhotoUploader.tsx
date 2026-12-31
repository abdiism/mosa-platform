import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ImagePlus,
  Link2,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { MAX_LISTING_PHOTOS } from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, Input, useToast } from '@ui/index.ts';
import {
  compressListingPhotoFile,
  validateHttpsPhotoUrl,
} from '@modules/listings/photo-upload.ts';

export interface ProductPhotoUploaderProps {
  photos: string[];
  onChange: (nextPhotos: string[]) => void;
}

export const ProductPhotoUploader: React.FC<ProductPhotoUploaderProps> = ({
  photos,
  onChange,
}) => {
  const { t } = useI18n();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');

  const remainingSlots = Math.max(0, MAX_LISTING_PHOTOS - photos.length);

  const handleFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    if (photos.length >= MAX_LISTING_PHOTOS) {
      showToast({
        title: t('Maximum 4 photos reached', 'Достигнут лимит: максимум 4 фото'),
        variant: 'warning',
      });
      return;
    }

    const slice = incoming.slice(0, MAX_LISTING_PHOTOS - photos.length);
    if (incoming.length > slice.length) {
      showToast({
        title: t(
          `Only ${slice.length} more photo(s) can be added (max 4).`,
          `Можно добавить ещё только ${slice.length} фото (максимум 4).`,
        ),
        variant: 'info',
      });
    }

    setProcessing(true);
    try {
      const added: string[] = [];
      for (const file of slice) {
        const result = await compressListingPhotoFile(file);
        added.push(result.dataUrl);
      }
      if (added.length > 0) {
        onChange([...photos, ...added].slice(0, MAX_LISTING_PHOTOS));
        showToast({
          title: t(
            `${added.length} photo(s) ready in gallery`,
            `Добавлено фото: ${added.length}`,
          ),
          variant: 'success',
        });
      }
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Could not process image', 'Не удалось обработать изображение'),
        variant: 'error',
      });
    } finally {
      setProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddUrl = () => {
    if (photos.length >= MAX_LISTING_PHOTOS) {
      showToast({
        title: t('Maximum 4 photos reached', 'Максимум 4 фото'),
        variant: 'warning',
      });
      return;
    }

    const valid = validateHttpsPhotoUrl(urlDraft);
    if (!valid) {
      showToast({
        title: t(
          'Enter a valid https:// image URL',
          'Введите корректную https:// ссылку на фото',
        ),
        variant: 'warning',
      });
      return;
    }

    onChange([...photos, valid].slice(0, MAX_LISTING_PHOTOS));
    setUrlDraft('');
  };

  const makeCover = (idx: number) => {
    if (idx <= 0 || idx >= photos.length) return;
    const next = [...photos];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    onChange(next);
  };

  const movePhoto = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const temp = next[idx];
    next[idx] = next[target];
    next[target] = temp;
    onChange(next);
  };

  const removePhoto = (idx: number) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  return (
    <div className="mosa-photo-studio">
      <div className="mosa-photo-studio__head">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="mosa-photo-studio__title">
              <Camera size={16} />
              {t('Product & Provider Style Photos', 'Фотографии работ и товаров')}
            </span>
            <Badge variant={photos.length > 0 ? 'green' : 'yellow'} size="sm">
              {photos.length} / {MAX_LISTING_PHOTOS}
            </Badge>
          </div>
          <p className="mosa-photo-studio__sub">
            {t(
              'Upload up to 4 crisp photos (styles, dishes, outfits, or workspace). Photo #1 becomes your cover card.',
              'Загрузите до 4 фото (стили причёсок, блюда, товары или студия). Фото №1 станет обложкой.',
            )}
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={remainingSlots === 0 || processing}
          loading={processing}
          leftIcon={<UploadCloud size={14} />}
          onClick={() => fileInputRef.current?.click()}
        >
          {t('Upload Photos', 'Загрузить фото')}
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="mosa-sr-only"
        aria-label={t('Upload up to 4 product photos', 'Загрузить до 4 фотографий')}
        onChange={(e) => {
          if (e.target.files) {
            void handleFiles(e.target.files);
          }
        }}
      />

      <div
        className={`mosa-photo-dropzone${dragging ? ' is-dragging' : ''}${remainingSlots === 0 ? ' is-full' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (remainingSlots > 0) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files && remainingSlots > 0) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => {
          if (remainingSlots > 0 && !processing) {
            fileInputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && remainingSlots > 0 && !processing) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <ImagePlus size={20} />
        <span>
          {remainingSlots > 0
            ? t(
                `Drop JPEG, PNG, or WebP images here — or click to choose (${remainingSlots} slot${remainingSlots > 1 ? 's' : ''} left)`,
                `Перетащите JPEG, PNG или WebP сюда — или нажмите для выбора (свободно мест: ${remainingSlots})`,
              )
            : t(
                'All 4 photo slots are filled. Remove or reorder photos below.',
                'Все 4 слота заполнены. Вы можете удалить или поменять порядок фото ниже.',
              )}
        </span>
      </div>

      <div className="mosa-photo-slots-grid">
        {Array.from({ length: MAX_LISTING_PHOTOS }).map((_, slotIdx) => {
          const src = photos[slotIdx];
          if (!src) {
            return (
              <button
                key={`empty-${slotIdx}`}
                type="button"
                className="mosa-photo-slot mosa-photo-slot--empty"
                disabled={processing}
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus size={18} />
                <span>
                  {slotIdx === 0
                    ? t('Cover Photo #1', 'Обложка №1')
                    : `${t('Style', 'Стиль')} #${slotIdx + 1}`}
                </span>
              </button>
            );
          }

          return (
            <div key={`photo-${slotIdx}`} className="mosa-photo-slot mosa-photo-slot--filled">
              <img src={src} alt={`Style ${slotIdx + 1}`} className="mosa-photo-slot__img" />
              <div className="mosa-photo-slot__top">
                <span className={`mosa-photo-slot__tag${slotIdx === 0 ? ' is-cover' : ''}`}>
                  {slotIdx === 0 ? (
                    <>
                      <Star size={10} fill="currentColor" />
                      {t('Cover #1', 'Обложка №1')}
                    </>
                  ) : (
                    `#${slotIdx + 1}`
                  )}
                </span>

                <button
                  type="button"
                  className="mosa-photo-slot__icon-btn is-danger"
                  title={t('Remove photo', 'Удалить фото')}
                  aria-label={t(`Remove photo ${slotIdx + 1}`, `Удалить фото ${slotIdx + 1}`)}
                  onClick={() => removePhoto(slotIdx)}
                >
                  <Trash2 size={12} />
                </button>
              </div>

              <div className="mosa-photo-slot__bar">
                <div style={{ display: 'inline-flex', gap: 4 }}>
                  <button
                    type="button"
                    className="mosa-photo-slot__icon-btn"
                    disabled={slotIdx === 0}
                    title={t('Move left', 'Влево')}
                    onClick={() => movePhoto(slotIdx, -1)}
                  >
                    <ArrowLeft size={12} />
                  </button>
                  <button
                    type="button"
                    className="mosa-photo-slot__icon-btn"
                    disabled={slotIdx === photos.length - 1}
                    title={t('Move right', 'Вправо')}
                    onClick={() => movePhoto(slotIdx, 1)}
                  >
                    <ArrowRight size={12} />
                  </button>
                </div>

                {slotIdx > 0 && (
                  <button
                    type="button"
                    className="mosa-photo-slot__cover-btn"
                    onClick={() => makeCover(slotIdx)}
                  >
                    {t('Set Cover', 'Сделать обложкой')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mosa-photo-url-row">
        <Input
          value={urlDraft}
          onChange={(e) => setUrlDraft(e.target.value)}
          placeholder="https://images.unsplash.com/... (optional external HTTPS photo URL)"
          aria-label={t('Add external HTTPS photo URL', 'Добавить HTTPS ссылку на фото')}
        />
        <Button
          type="button"
          variant="secondary"
          size="md"
          disabled={remainingSlots === 0 || !urlDraft.trim()}
          leftIcon={<Link2 size={14} />}
          onClick={handleAddUrl}
        >
          {t('Add URL', 'Добавить URL')}
        </Button>
      </div>
    </div>
  );
};
