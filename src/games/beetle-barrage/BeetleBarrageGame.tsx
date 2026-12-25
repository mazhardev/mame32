import { ArcadeGame } from '../_shared/arcade/ArcadeGame';
import { spec } from './spec';

export default function BeetleBarrageGame() {
  return <ArcadeGame spec={spec} maxHeight={0.82} />;
}
