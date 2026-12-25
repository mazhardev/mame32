import { ArcadeGame } from '../_shared/arcade/ArcadeGame';
import { spec } from './spec';

export default function WallTrapGame() {
  return <ArcadeGame spec={spec} maxHeight={0.78} />;
}
