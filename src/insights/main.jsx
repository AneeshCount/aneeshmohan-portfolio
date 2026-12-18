import '../fonts.js';
import '../index.css';
import ConsentBanner from '../consent.jsx';
import Insights from './Insights.jsx';
import { boot } from '../boot.jsx';

boot(
  <>
    <Insights />
    <ConsentBanner />
  </>
);
