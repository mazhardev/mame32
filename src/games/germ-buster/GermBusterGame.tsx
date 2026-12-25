import { ArcadeGame } from '../_shared/arcade/ArcadeGame';
import { spec } from './spec';

export default function GermBusterGame() {
  return <ArcadeGame spec={spec} maxHeight={0.82} />;
}
