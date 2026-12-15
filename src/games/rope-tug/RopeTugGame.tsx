import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function RopeTugGame() {
  return <CampaignGame gameId="rope-tug" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.8} />;
}
