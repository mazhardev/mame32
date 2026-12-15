import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function CritterClashGame() {
  return <CampaignGame gameId="critter-clash" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
