import { ArcadeGame } from '../_shared/arcade/ArcadeGame';
import { spec } from './spec';

export default function BrickVolleyGame() {
  return <ArcadeGame spec={spec} maxHeight={0.82} />;
}
