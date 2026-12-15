import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function MergeLegionGame() {
  return <CampaignGame gameId="merge-legion" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
