// Entry of the article page: styles, click counting and the suggestion form; the text itself is static HTML
// (build/article.ts).
import './style.css';
import { wireArticle } from './analytics.js';
import { wireFeedback } from './feedback.js';

wireArticle();
wireFeedback();
