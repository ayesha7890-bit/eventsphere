import { useState } from 'react';
import { fileUrl } from '../api/api';

// Tasveer dikhata hai. Na ho ya load na ho to naam ka pehla harf.
// variant "round" = insaan ki profile picture, "logo" = company ka logo (chaukor, halka background)
export default function Avatar({ src, name, size = 40, variant = 'round' }) {
  const [failedSrc, setFailedSrc] = useState('');
  const show = Boolean(src) && failedSrc !== src;
  const initial = (name || '?').trim().charAt(0).toUpperCase();

  return (
    <span
      className={'avatar avatar-' + variant + (show ? ' has-img' : '')}
      style={{ '--size': size + 'px' }}
    >
      {show ? (
        <img
          src={fileUrl(src)}
          alt={name ? name + (variant === 'logo' ? ' logo' : '') : ''}
          loading="lazy"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        initial
      )}
    </span>
  );
}
