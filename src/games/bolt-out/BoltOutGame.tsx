import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function BoltOutGame() {
  return <CampaignGame gameId="bolt-out" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
