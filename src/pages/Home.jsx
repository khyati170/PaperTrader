// import Hero from "../components/hero";
// import FeatureSection from "../components/FeatureSection";

// import HowItworks from "../components/HowItworks";
// import FinalCTA from "../components/FinalCTA";
// import Footer from "../components/Footer";

// function Home({ isAuthenticated }) {
//   return (
//     <>
//       <Hero isAuthenticated={isAuthenticated} />
//       <HowItworks />
//       <FeatureSection/>
//       <FinalCTA isAuthenticated={isAuthenticated} />
//       <Footer/>


      
//     </>
//   );
// }

// export default Home;

import Hero from "../components/hero";
import TopMovers from "../components/TopMovers";
import FeatureSection from "../components/FeatureSection";
import HowItworks from "../components/HowItworks";
import FinalCTA from "../components/FinalCTA";
import Footer from "../components/Footer";
import { useReveal } from "../hooks/useReveal";

function Home({ isAuthenticated }) {
  useReveal();

  return (
    <>
      <Hero isAuthenticated={isAuthenticated} />
      <TopMovers />
      <HowItworks />
      <FeatureSection />
      <FinalCTA isAuthenticated={isAuthenticated} />
      <Footer />
    </>
  );
}

export default Home;