'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, GripVertical, ImagePlus, Play, Star, Trash2 } from 'lucide-react';
import { studioApi } from '@/lib/studioApi';
import GalleryTab from '@/components/college/GalleryTab';
import { ROOT, target } from './forms';
import { button, primary, input, panel } from './shared';

const categories = ['Campus', 'Classroom', 'Laboratory', 'Library', 'Hostel', 'Sports', 'Auditorium', 'Cafeteria', 'Other'];
const photo = url => ({ url, caption: '', category: 'Campus' });
const video = url => ({ url, title: '' });

import { videoId } from '@/components/college/videoId';

export function readGallery(fields) {
  function entries(key, url, make) {
    const items = fields.campus_gallery?.[key] || [];
    const first = url && (items[0]?.url === url ? items[0] : make(url));
    return [...(first ? [first] : []), ...items.slice(1).filter(item => item.url !== url)];
  }
  return {
    photos: entries('photos', fields.campus_image, photo),
    videos: entries('videos', fields.youtube_url, video),
  };
}

export function MediaPreview({ gallery, name = 'College' }) {
  const images = gallery.photos.map(({ url, ...meta }, i) => ({ ...meta, image: url, is_primary: i === 0 }));
  const videos = gallery.videos.filter(item => videoId(item.url)).map(item => ({ video_url: item.url, title: item.title }));
  if (!images.length && !videos.length) return <p className="text-sm">No campus media to display.</p>;
  return <GalleryTab college={{ name, images, videos }} />;
}

export default function CampusMedia({ row, canEdit, proposal, onSave }) {
  const router = useRouter();
  const [initial] = useState(() => readGallery(row.fields));
  const [gallery, setGallery] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const [removed, setRemoved] = useState(null);
  const dragIndex = useRef(null);
  const { photos, videos } = gallery;
  const name = row.fields.display_name;
  const changed = JSON.stringify(initial) !== JSON.stringify(gallery);
  const ids = videos.map(v => videoId(v.url));
  const invalid = ids.includes('') || new Set(ids).size !== ids.length;
  const small = button + ' !px-2 !py-1 !text-xs';
  const update = (key, items) => {
    setError('');
    setGallery(old => ({ ...old, [key]: items }));
  };
  function patch(key, i, value) {
    update(key, gallery[key].map((item, index) => index === i ? { ...item, ...value } : item));
  }
  function remove(key, i) {
    setRemoved({ key, i, item: gallery[key][i] });
    update(key, gallery[key].filter((_, index) => index !== i));
  }
  function move(key, from, to) {
    const next = [...gallery[key]];
    if (from == null || from === to || to < 0 || to >= next.length) return;
    next.splice(to, 0, next.splice(from, 1)[0]);
    update(key, next);
  }
  function arrows(key, i) {
    return [-1, 1].map(d => {
      const label = 'Move ' + (key === 'photos' ? 'photo ' : 'video ') + (i + 1) + (d < 0 ? ' earlier' : ' later');
      return <button key={d} aria-label={label} title={label} className={small} disabled={!gallery[key][i+d]}
        onClick={() => move(key, i, i+d)}>{d < 0 ? <ArrowLeft size={15}/> : <ArrowRight size={15}/>}</button>;
    });
  }

  async function upload(event, replaceIndex) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    const next = [...photos];
    const failed = [];
    for (const [index, file] of files.entries()) {
      setBusy('Uploading ' + (index + 1) + ' of ' + files.length + '…');
      try {
        if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type)) throw new Error('Choose JPEG, PNG or WebP.');
        const data = new FormData();
        data.append('file', file, 'campus.' + file.type.split('/')[1]);
        data.append('title', (name + ' · ' + file.name).slice(0, 180));
        data.append('folder', 'Campuses');
        const { url } = await studioApi.uploadAsset(data);
        if (!url?.startsWith('/v2-media/cms/assets/')) throw new Error('Photo unavailable.');
        if (replaceIndex == null) next.push(photo(url));
        else next[replaceIndex] = { ...next[replaceIndex], url };
      } catch (err) {
        failed.push(file.name + ' — ' + (err.message || 'Upload failed'));
      }
    }
    update('photos', next);
    setError(failed.join(' · '));
    setBusy('');
  }

  async function save() {
    setBusy('Saving media…');
    setError('');
    try {
      const fields = { campus_gallery: gallery, campus_image: photos[0]?.url || null, youtube_url: videos[0]?.url || null };
      const payload = { targets: [target('campus', row.public_key, fields, row.latest)] };
      if (proposal) {
        await onSave({ title: proposal.title, summary_note: proposal.summary_note, payload_hash: proposal.payload_hash, payload });
      } else {
        const draft = await studioApi.catalogV2('', { operation: 'create', guided: true,
          title: ('Campus media · ' + name).slice(0, 160), summary_note: 'Update campus photos and videos.', payload });
        router.push(ROOT + '/' + draft.id);
      }
    } catch (err) {
      setError(err.message || 'Unable to save media. Please retry.');
    } finally { setBusy(''); }
  }

  if (!canEdit) return <section className={panel}><MediaPreview gallery={gallery} name={name} /></section>;
  return <section aria-label="Campus Media" className="space-y-4">
    <header className={panel + ' flex flex-wrap items-center justify-between gap-3'}>
      <div><h2 className="font-semibold text-lg">Campus Media</h2>
        <p className="text-sm text-[var(--cms-text-secondary)]">Save a media draft to review and publish separately. The live page stays unchanged until publication.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={!!busy} onClick={() => setPreview(!preview)}>{preview ? 'Back to editing' : 'Preview gallery'}</button>
        <button className={primary} disabled={!!busy || !changed || invalid || !!link.trim()} onClick={save}>{busy || (proposal ? 'Save changes' : 'Save media draft')}</button>
      </div>
    </header>
    {error && <div role="alert" className="text-sm text-red-700">{error}</div>}
    {removed && <div role="status" className="flex gap-3 text-sm">Removed from this gallery.
      <button disabled={!!busy} className="underline" onClick={() => {
        const next = [...gallery[removed.key]];
        next.splice(removed.i, 0, removed.item);
        update(removed.key, next);
        setRemoved(null);
      }}>Undo</button></div>}
    {preview ? <div className={panel}><MediaPreview gallery={gallery} name={name}/></div> :
      <fieldset disabled={!!busy} className="min-w-0 space-y-4">
        <section className={panel + ' space-y-4'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-semibold">Photos ({photos.length})</h3>
              <p className="text-sm text-[var(--cms-text-secondary)]">Drag photos or use the arrows to reorder. The first photo is the cover.</p>
            </div>
            <label className={primary + ' focus-within:ring-2'}><ImagePlus size={16}/> Add photos
              <input className="sr-only" type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={e => upload(e)} />
            </label>
          </div>
          {!photos.length && <p className="rounded-xl border border-dashed border-[var(--cms-border-strong)] p-8 text-center text-sm">Select one or more JPEG, PNG or WebP photos you have permission to publish.</p>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {photos.map((item, i) => <article key={item.url} className="rounded-xl border border-[var(--cms-border)] overflow-hidden"
              onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!busy) move('photos', dragIndex.current, i); dragIndex.current = null; }}>
              <div className="relative cursor-grab" draggable onDragStart={e => { dragIndex.current = i; e.dataTransfer.setData('text/plain', String(i)); }} onDragEnd={() => { dragIndex.current = null; }}>
                <img draggable={false} className="w-full aspect-video object-cover" src={item.url} alt={item.caption || name + ' photo ' + (i + 1)}/>
                <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-1 text-white text-xs flex gap-1 items-center"><GripVertical size={14}/>{i ? i + 1 : 'Cover'}</span>
              </div>
              <div className="space-y-2 p-3">
                <input className={input} maxLength={200} placeholder="Add a caption" aria-label={'Caption ' + (i+1)} value={item.caption} onChange={e => patch('photos', i, { caption: e.target.value })}/>
                <select className={input} aria-label={'Category ' + (i+1)} value={item.category} onChange={e => patch('photos', i, { category: e.target.value })}>
                  {categories.map(cat => <option key={cat}>{cat}</option>)}
                </select>
                <div className="flex flex-wrap gap-1.5">
                  {arrows('photos', i)}
                  {i > 0 && <button className={small} onClick={() => move('photos', i, 0)}><Star size={14}/>Set cover</button>}
                  <label className={small + ' focus-within:ring-2'}>Replace<input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={e => upload(e, i)}/></label>
                  <button className={small + ' !text-red-700'} onClick={() => remove('photos', i)}><Trash2 size={14}/>Remove</button>
                </div>
              </div>
            </article>)}
          </div>
        </section>
        <section className={panel + ' space-y-4'}>
          <h3 className="font-semibold">YouTube videos ({videos.length})</h3>
          <div className="flex flex-wrap items-center gap-2">
            <input className={input + ' flex-1 min-w-48'} type="url" aria-label="New YouTube link" placeholder="Paste a YouTube video or Shorts link" value={link} onChange={e => setLink(e.target.value)}/>
            <button className={button} disabled={!videoId(link) || ids.includes(videoId(link))} onClick={() => {
              update('videos', [...videos, video(link.trim())]); setLink('');
            }}><Play size={15}/> Add video</button>
          </div>
          {link.trim() && <p className="text-sm">{!videoId(link) ? 'Enter a valid YouTube link.' : ids.includes(videoId(link)) ? 'This video is already in the gallery.' : 'Click Add video to include this link.'}</p>}
          {invalid && <p role="alert" className="text-sm text-red-700">Each video needs a valid, unique YouTube link.</p>}
          {videos.map((item, i) => <div key={i} className="grid gap-3 items-center sm:grid-cols-[160px_1fr_auto]">
            {ids[i] ? <a href={'https://youtu.be/' + ids[i]} target="_blank" rel="noopener noreferrer"><img className="aspect-video w-full rounded-lg object-cover" src={'https://i.ytimg.com/vi/' + ids[i] + '/hqdefault.jpg'} alt={'Watch video ' + (i+1)}/></a> : <span>Invalid link</span>}
            <div className="space-y-2">
              <input className={input} value={item.title} maxLength={160} placeholder="Video title" aria-label={'Video title ' + (i+1)} onChange={e => patch('videos', i, { title: e.target.value })}/>
              <input className={input} value={item.url} maxLength={2048} aria-label={'Video link ' + (i+1)} onChange={e => patch('videos', i, { url: e.target.value.trim() })}/>
            </div>
            <div className="flex gap-1">{arrows('videos', i)}<button className={small + ' !text-red-700'} onClick={() => remove('videos', i)}>Remove video</button></div>
          </div>)}
        </section>
      </fieldset>}
    {changed && <p className="text-sm flex items-center gap-1"><Check size={14}/> Unsaved changes · Removing media here keeps the file in the Media Library.</p>}
  </section>;
}

