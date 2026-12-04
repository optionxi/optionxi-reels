import React from "react";
import { Composition } from "remotion";

import ReelAppIntroV4, { config as configAppIntroV4 } from "./Reels - App Intro/Reel-Intro-v4";
import ReelGalton, { config as configGalton } from "./Reels - Math Contents/Reel-Galton board Screener";

import ReelAppIntroV3, { config as configAppIntroV3 } from "./Reels - App Intro/Reel-Intro-v3";
import ReelAppIntroV2, { config as configAppIntroV2 } from "./Reels - App Intro/Reel-Intro-v2";
import ReelAppIntroV1, { config as configAppIntroV1 } from "./Reels - App Intro/Reel-Intro";
import ReelAvatarHowItWorksV2, { config as configAvatarV2 } from "./Reels - Avatar How it works/Avatar-Reel-How it works V2";
import ReelAvatarHowItWorksV1, { config as configAvatarV1 } from "./Reels - Avatar How it works/Avatar-Reel-How it works";
import ReelMarketSentiment, { config as configMarketSentiment } from "./Reels - App Features/Reel-Market Sentiment";
import ReelStockResearch, { config as configStockResearch } from "./Reels - App Features/Reel-Stock Research";
import ReelScreeners, { config as configScreeners } from "./Reels - App Features/Reel-Screeners";
import YoutubeIntro, { config as configYoutubeIntro } from "./Youtube/Youtube-Intro";
import ReelVolumeJumps, { config as configVolumeJumps } from "./Reels - App Features/Reel-Stock Volume Jump";
import ReelScreenerPro , { config as configReelScreenerPro } from "./Reels - App Features/Reel-Stock Screeners Pro";
import ReelOpenSource , { config as configOpenSource } from "./Reels- Build Publically/Reel- How I build using AI and Opensourced it";
import ReelFree, { config as configFree } from "./Reels- Build Publically/Reel- Create your own AI videos";
import ReelPart1, { config as configPart1 } from "./Reels- Build Publically/Reel- part 1- Free servers Oracle";
import ReelGold, { config as configGold } from "./Reels - Math Contents/Reel-Gamblers fallacy";
import RsaPostQuantumReel, { config as configRSA } from "./Reels - News/Reel-RSA Cracked";
export const RemotionRoot: React.FC = () => (
  <>
    {/* Active reel — shown first in Studio */}
    
    {/* <Composition id="VolumeJumps"  component={ReelVolumeJumps} {...configVolumeJumps} /> */}
    {/* <Composition id="ScreenersPro" component={ReelScreenerPro} {...configReelScreenerPro} /> */}
    {/* <Composition id="OpenSource" component={ReelOpenSource} {...configOpenSource} />. */}
    {/* <Composition id="FreeReel" component={ReelFree} {...configFree} /> */}
    {/* <Composition id="Part1FreeServer" component={ReelPart1} {...configPart1} /> */}
    {/* <Composition id="GoldGamblersFallacy" component={ReelGold} {...configGold} /> */}
    <Composition id="RSACracked" component={RsaPostQuantumReel} {...configRSA} />

    {/* Other reels — keep for reference / quick switching */}
    {/* <Composition id="GaltonBoard" component={ReelGalton} {...configGalton} /> */}
    {/* <Composition id="AppIntrov4"          component={ReelAppIntroV4}         {...configAppIntroV4} /> */}
    {/* <Composition id="OptionXiReel"          component={ReelAppIntroV3}         {...configAppIntroV3} />
    <Composition id="AppIntroV2"            component={ReelAppIntroV2}         {...configAppIntroV2} />
    <Composition id="AppIntroV1"            component={ReelAppIntroV1}         {...configAppIntroV1} />
    <Composition id="AvatarHowItWorksV2"    component={ReelAvatarHowItWorksV2} {...configAvatarV2} />
    <Composition id="AvatarHowItWorksV1"    component={ReelAvatarHowItWorksV1} {...configAvatarV1} />
    <Composition id="MarketSentiment"       component={ReelMarketSentiment}    {...configMarketSentiment} />
    <Composition id="StockResearch"         component={ReelStockResearch}      {...configStockResearch} />
    <Composition id="Screeners"             component={ReelScreeners}          {...configScreeners} />
    <Composition id="YoutubeIntro"          component={YoutubeIntro}           {...configYoutubeIntro} /> */}
  </>
);