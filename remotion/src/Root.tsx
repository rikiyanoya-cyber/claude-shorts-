import { Composition, staticFile } from "remotion";
import { ShortVideo } from "./ShortVideo";
import { ShortVideoPropsSchema } from "./types";
import { AltPathLong } from "./whatif/AltPathLong";
import { Timeline } from "./whatif/types";
import { CameraReel, CAMERA_REEL_FRAMES } from "./camera/CameraReel";
import { SamuraiHug, SamuraiHugCover, HUG_FRAMES } from "./samurai/SamuraiHug";
import { SamuraiOnce, SamuraiOnceCover, ONCE_FRAMES } from "./samurai/SamuraiOnce";
import { McdOpening, MCD_FRAMES } from "./companies/McdOpening";
import { McdEpisode, MCD_EP_FRAMES } from "./companies/McdEpisode";
import { NikeEpisode, NIKE_EP_FRAMES } from "./companies/NikeEpisode";
import { NintendoEpisode, NINTENDO_EP_FRAMES } from "./companies/NintendoEpisode";
import { ConsoleRace, RACE_FRAMES } from "./companies/ConsoleRace";
import { SpotEpisode, SPOT_TEST_END, SPOT_FRAMES } from "./companies/SpotEpisode";
import { SpotThumb } from "./companies/SpotThumb";
import { WrongCarStills, WC_S5, WC_S7_END, WrongCarEpisode, WC_END, WrongCarCover, WrongCarStory, WrongCarStory1Video, WC_STORY1_LEN } from "./companies/WrongCar";
import { IAEp2, IA2_PART1_END, IA2_OPEN, IA2_FULL_END } from "./companies/IAEp2";
import { BornInNorway, NO_LEN } from "./wydk/BornInNorway";
import { RomaniaLongOpen, RL_OPEN_END } from "./wydk/RomaniaLongOpen";
import { RomaniaLong, RL_TOTAL } from "./wydk/RomaniaLong";
import { TokyoReel, TK_END } from "./wydk/TokyoReel";
import { SwissReel, SW_END } from "./wydk/SwissReel";
import { EgyptReel, EG_END } from "./wydk/EgyptReel";
import { GreeceReel, GR_END } from "./wydk/GreeceReel";
import { IndonesiaMapTest, MAP_LEN } from "./wydk/IndonesiaMap";
import { IndonesiaReel, ID_END } from "./wydk/IndonesiaReel";
import { ItalyReel, IT_END } from "./wydk/ItalyReel";
import { KoreaReel, KR_END } from "./wydk/KoreaReel";
import { QatarReel, QA_END } from "./wydk/QatarReel";
import { EnglandReel, EN_END } from "./wydk/EnglandReel";
import { GermanyReel, DE_END } from "./wydk/GermanyReel";
import { MoroccoReel, MA_END } from "./wydk/MoroccoReel";
import { BrisbaneReel, BR_END } from "./wydk/BrisbaneReel";
import { MontrealReel, MO_END } from "./wydk/MontrealReel";
import { CebuReel, CE_END } from "./wydk/CebuReel";
import { LagosReel, LA_END } from "./wydk/LagosReel";
import { GeorgiaReel, GE_END } from "./wydk/GeorgiaReel";
import { ColombiaReel, CO_END } from "./wydk/ColombiaReel";
import { SamuraiLong, SL_END } from "./wydk/SamuraiLong";
import { SamuraiLongSample, SLS_END } from "./wydk/SamuraiLongSample";
import { SaudiReel, SA_END } from "./wydk/SaudiReel";
import { VietnamReel, VN_END } from "./wydk/VietnamReel";
import { SpainReel, ES_END } from "./wydk/SpainReel";
import { ChileReel, CL_END } from "./wydk/ChileReel";
import { UsaTour, USA_END } from "./wydk/UsaTour";
import { IndiaTour, INDIA_END } from "./wydk/IndiaTour";
import { HungaryTour, HUNGARY_END } from "./wydk/HungaryTour";
import { RomaniaTour, ROMANIA_END } from "./wydk/RomaniaTour";
import { RussiaTour, RUSSIA_END } from "./wydk/RussiaTour";
import { BrazilTour, BrazilTourCover, BRAZIL_END } from "./wydk/BrazilTour";
import { Roudoku1, RD1_END } from "./wydk/Roudoku1";
import { Fam1Episode, FAM1_SAMPLE_END, FAM1_FRAMES } from "./companies/Fam1Episode";

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="ShortVideo"
        component={ShortVideo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={30 * 30}
        schema={ShortVideoPropsSchema}
        defaultProps={{
          clipSrc: "",
          sourceWidth: 1920,
          sourceHeight: 1080,
          crop: { x: 0, y: 0, w: 607, h: 1080 },
          cropKeyframes: [],
          captions: [],
          captionStyle: "bold" as const,
          hookLine1: "",
          hookLine2: "",
          showProgressBar: true,
          durationInSeconds: 30,
        }}
        calculateMetadata={({ props }) => {
          return {
            durationInFrames: Math.ceil(props.durationInSeconds * 30),
            fps: 30,
            width: 1080,
            height: 1920,
          };
        }}
      />
      <Composition
        id="AltPathLong"
        component={AltPathLong}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={300}
        defaultProps={{ timeline: { labels: { brand: "", series: "", alt: "", continuesAfter: "", realWhere: "", handle: "" }, realChoices: [], altChoices: [], segments: [], totalFrames: 300 } as Timeline }}
        calculateMetadata={async ({ props }) => {
          // timeline.json is written by whatif/prep.py
          const timeline: Timeline = props.timeline.segments.length
            ? props.timeline
            : await fetch(staticFile("whatif/timeline.json")).then((r) => r.json());
          return { durationInFrames: timeline.totalFrames, props: { timeline } };
        }}
      />
      <Composition id="SamuraiHug" component={SamuraiHug} width={1080} height={1920} fps={30} durationInFrames={HUG_FRAMES} />
      <Composition id="SamuraiHugCover" component={SamuraiHugCover} width={1080} height={1920} fps={30} durationInFrames={1} />
      <Composition id="SamuraiOnce" component={SamuraiOnce} width={1080} height={1920} fps={30} durationInFrames={ONCE_FRAMES} />
      <Composition id="SamuraiOnceCover" component={SamuraiOnceCover} width={1080} height={1920} fps={30} durationInFrames={1} />
      <Composition id="McdOpening" component={McdOpening} width={1920} height={1080} fps={30} durationInFrames={MCD_FRAMES} />
      <Composition id="McdEpisode" component={McdEpisode} width={1920} height={1080} fps={30} durationInFrames={MCD_EP_FRAMES} />
      <Composition id="NikeEpisode" component={NikeEpisode} width={1920} height={1080} fps={30} durationInFrames={NIKE_EP_FRAMES} />
      <Composition id="Roudoku1" component={Roudoku1} width={1920} height={1080} fps={30} durationInFrames={Math.round(RD1_END * 30)} />
      <Composition id="EgyptReel" component={EgyptReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(EG_END * 30)} />
      <Composition id="IndonesiaReel" component={IndonesiaReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(ID_END * 30)} />
      <Composition id="ItalyReel" component={ItalyReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(IT_END * 30)} />
      <Composition id="KoreaReel" component={KoreaReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(KR_END * 30)} />
      <Composition id="EnglandReel" component={EnglandReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(EN_END * 30)} />
      <Composition id="GermanyReel" component={GermanyReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(DE_END * 30)} />
      <Composition id="MoroccoReel" component={MoroccoReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(MA_END * 30)} />
      <Composition id="BrisbaneReel" component={BrisbaneReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(BR_END * 30)} />
      <Composition id="MontrealReel" component={MontrealReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(MO_END * 30)} />
      <Composition id="CebuReel" component={CebuReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(CE_END * 30)} />
      <Composition id="LagosReel" component={LagosReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(LA_END * 30)} />
      <Composition id="GeorgiaReel" component={GeorgiaReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(GE_END * 30)} />
      <Composition id="ColombiaReel" component={ColombiaReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(CO_END * 30)} />
      <Composition id="SamuraiLong" component={SamuraiLong} width={1920} height={1080} fps={30} durationInFrames={Math.round(SL_END * 30)} />
      <Composition id="SamuraiLongSample" component={SamuraiLongSample} width={1920} height={1080} fps={30} durationInFrames={Math.round(SLS_END * 30)} />
      <Composition id="SaudiReel" component={SaudiReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(SA_END * 30)} />
      <Composition id="VietnamReel" component={VietnamReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(VN_END * 30)} />
      <Composition id="SpainReel" component={SpainReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(ES_END * 30)} />
      <Composition id="ChileReel" component={ChileReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(CL_END * 30)} />
      <Composition id="QatarReel" component={QatarReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(QA_END * 30)} />
      <Composition id="IndonesiaMapTest" component={IndonesiaMapTest} width={1080} height={1920} fps={30} durationInFrames={Math.round(MAP_LEN * 30)} />
      <Composition id="UsaTour" component={UsaTour} width={1080} height={1920} fps={30} durationInFrames={Math.round(USA_END * 30)} />
      <Composition id="IndiaTour" component={IndiaTour} width={1080} height={1920} fps={30} durationInFrames={Math.round(INDIA_END * 30)} />
      <Composition id="HungaryTour" component={HungaryTour} width={1080} height={1920} fps={30} durationInFrames={Math.round(HUNGARY_END * 30)} />
      <Composition id="RomaniaTour" component={RomaniaTour} width={1080} height={1920} fps={30} durationInFrames={Math.round(ROMANIA_END * 30)} />
      <Composition id="RussiaTour" component={RussiaTour} width={1080} height={1920} fps={30} durationInFrames={Math.round(RUSSIA_END * 30)} />
      <Composition id="BrazilTour" component={BrazilTour} width={1080} height={1920} fps={30} durationInFrames={Math.round(BRAZIL_END * 30)} />
      <Composition id="BrazilTourCover" component={BrazilTourCover} width={1080} height={1920} fps={30} durationInFrames={1} />
      <Composition id="GreeceReel" component={GreeceReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(GR_END * 30)} />
      <Composition id="SwissReel" component={SwissReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(SW_END * 30)} />
      <Composition id="TokyoReel" component={TokyoReel} width={1080} height={1920} fps={30} durationInFrames={Math.round(TK_END * 30)} />
      <Composition id="RomaniaLong" component={RomaniaLong} width={1920} height={1080} fps={30} durationInFrames={Math.round(RL_TOTAL * 30)} />
      <Composition id="RomaniaLongOpen" component={RomaniaLongOpen} width={1920} height={1080} fps={30} durationInFrames={Math.round(RL_OPEN_END * 30)} />
      <Composition id="WydkNorway" component={BornInNorway} width={1080} height={1920} fps={30} durationInFrames={Math.round(NO_LEN * 30)} />
      <Composition id="IAEp2Full" component={IAEp2} width={1920} height={1080} fps={30} durationInFrames={Math.round(IA2_FULL_END * 30)} defaultProps={{ full: true }} />
      <Composition id="IAEp2Intro" component={IAEp2} width={1920} height={1080} fps={30} durationInFrames={Math.round(IA2_OPEN * 30)} defaultProps={{ intro: true }} />
      <Composition id="IAEp2Part1" component={IAEp2} width={1920} height={1080} fps={30} durationInFrames={Math.round(IA2_PART1_END * 30)} />
      <Composition id="SpotEpisode" component={SpotEpisode} width={1920} height={1080} fps={30} durationInFrames={SPOT_FRAMES} />
      <Composition id="WrongCarEpisode" component={WrongCarEpisode} width={1080} height={1920} fps={30} durationInFrames={Math.round(WC_END * 30)} />
      <Composition id="WrongCarStory1Video" component={WrongCarStory1Video} width={1080} height={1920} fps={30} durationInFrames={WC_STORY1_LEN * 30} />
      <Composition id="WrongCarStory" component={WrongCarStory} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ v: "1" }} />
      <Composition id="WrongCarCover" component={WrongCarCover} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ v: "A" }} />
      <Composition id="WrongCarStills" component={WrongCarStills} width={1080} height={1920} fps={30} durationInFrames={Math.round((WC_S7_END - WC_S5) * 30)} />
      <Composition id="SpotThumb" component={SpotThumb} width={1280} height={720} fps={30} durationInFrames={1} defaultProps={{ v: "A" }} />
      <Composition id="SpotTest" component={SpotEpisode} width={1920} height={1080} fps={30} durationInFrames={Math.round(SPOT_TEST_END * 30)} />
      <Composition id="Fam1Episode" component={Fam1Episode} width={1920} height={1080} fps={30} durationInFrames={FAM1_FRAMES} />
      <Composition id="Fam1Sample" component={Fam1Episode} width={1920} height={1080} fps={30} durationInFrames={Math.round(FAM1_SAMPLE_END * 30)} />
      <Composition id="ConsoleRace" component={ConsoleRace} width={1080} height={1920} fps={30} durationInFrames={RACE_FRAMES} />
      <Composition id="NintendoEpisode" component={NintendoEpisode} width={1920} height={1080} fps={30} durationInFrames={NINTENDO_EP_FRAMES} />
      <Composition id="CameraReel" component={CameraReel} width={1920} height={1080} fps={30} durationInFrames={CAMERA_REEL_FRAMES} />
    </>
  );
};
