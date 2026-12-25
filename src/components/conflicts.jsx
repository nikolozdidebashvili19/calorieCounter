import { Notice } from './ui';
export default function Conflicts({ list }) {
  return list?.length > 0 && <Notice tone="warn">This may contain something you avoid: <strong>{list.join(', ')}</strong>. We can’t confirm every ingredient, so check before eating.</Notice>;
}
