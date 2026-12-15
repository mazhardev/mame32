import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function SumoShoveGame() {
  return <CampaignGame gameId="sumo-shove" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
