import { useEffect, useRef, useState } from 'react';
import { CloudUpload, FileImage, FolderOpen, X } from 'lucide-react';
import { imageTypes, validateImageUpload } from './image-upload';

export default function ImageUploadField({ id, label, field, error, currentUrl, originalValue = '', feminine = false }) {
  const inputRef = useRef(null);
  const previewRef = useRef(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [dropError, setDropError] = useState('');
  const file = field.value instanceof File ? field.value : null;
  const previewFile = file && validateImageUpload(file) === true;
  useEffect(() => {
    if (!file && inputRef.current) inputRef.current.value = '';
    if (!previewFile || !previewRef.current) return;
    const url = URL.createObjectURL(file);
    previewRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file, previewFile]);

  function selectFile(files) {
    setDropError('');
    if (files?.length > 1) { setDropError('Choisissez une seule image à la fois.'); return; }
    if (files?.[0]) field.onChange(files[0]);
  }

  const article = feminine ? 'la' : 'le';
  const ofArticle = feminine ? 'de la' : 'du';
  const message = dropError || error?.message;
  const hasImage = previewFile || (!file && currentUrl);

  return <div className="smtp-field magasin-upload">
    <label htmlFor={id}>{label}</label>
    <div className={`magasin-upload-zone${dragging ? ' is-dragging' : ''}${message ? ' has-error' : ''}`} onDragEnter={event => { event.preventDefault(); dragDepth.current++; setDragging(true); }} onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }} onDragLeave={event => { event.preventDefault(); if (--dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false); } }} onDrop={event => { event.preventDefault(); dragDepth.current = 0; setDragging(false); selectFile(event.dataTransfer.files); }}>
      <input className="sr-only" id={id} type="file" tabIndex={-1} name={field.name} ref={inputRef} onBlur={field.onBlur} onChange={event => selectFile(event.target.files)} accept={imageTypes.join(',')} aria-invalid={Boolean(message)} aria-describedby={`${id}-hint${message ? ` ${id}-error` : ''}`} />
      <span className="magasin-upload-icon" aria-hidden="true"><CloudUpload size={28} strokeWidth={1.6} /></span>
      <p className="magasin-upload-title">{dragging ? 'Déposez votre image ici' : 'Glissez votre image ici'}</p>
      <p className="magasin-upload-subtitle">ou choisissez un fichier sur votre appareil</p>
      <button className="magasin-upload-browse" type="button" ref={element => field.ref(element)} onBlur={() => field.onBlur()} onClick={() => inputRef.current?.click()} aria-label={`Importer ${article} ${label.toLowerCase()}`} aria-describedby={`${id}-hint${message ? ` ${id}-error` : ''}`}><FolderOpen size={18} aria-hidden="true" />Parcourir les fichiers</button>
      <p className="magasin-upload-formats" id={`${id}-hint`}>PNG, JPG, WebP, SVG ou ICO · 2 Mo max.</p>
    </div>
    {(file || currentUrl) && <div className="magasin-upload-file">
      <div className="magasin-upload-thumbnail">{hasImage ? <img ref={previewRef} src={!file ? currentUrl : undefined} alt={`Aperçu ${ofArticle} ${label.toLowerCase()}`} className="magasin-upload-preview" /> : <FileImage size={24} aria-hidden="true" />}</div>
      <div className="magasin-upload-file-info"><p title={file?.name}>{file?.name || `${label} ${feminine ? 'actuelle' : 'actuel'}`}</p><span>{file ? `${Math.max(1, Math.round(file.size / 1024))} Ko · À enregistrer` : 'Image actuelle'}</span></div>
      {file && <button className="magasin-upload-remove" type="button" aria-label={`Annuler le choix ${ofArticle} ${label.toLowerCase()}`} onClick={() => { field.onChange(originalValue); setDropError(''); if (inputRef.current) inputRef.current.value = ''; }}><X size={18} aria-hidden="true" /></button>}
    </div>}
    {message && <p className="smtp-field-error" id={`${id}-error`} role="alert">{message}</p>}
  </div>;
}
