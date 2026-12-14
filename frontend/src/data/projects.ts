import { Project } from '../types/project';
import tanneryBiodiesel1Img from '../../assets/img/projects/tannery-biodiesel-1.webp';
import tanneryBiodiesel2Img from '../../assets/img/projects/tannery-biodiesel-2.webp';
import cigaretteFilter1Img from '../../assets/img/projects/cigarette-filter-1.webp';
import cigaretteFilter2Img from '../../assets/img/projects/cigarette-filter-2.webp';

export const projectsData: Project[] = [
  {
    id: 'proj-1',
    title: 'Tannery waste to Bio-diesel',
    description:
      'Transforming industrial hazardous waste to bio diesel by Hydro Thermal Liquifaction process.',
    keyNotes: ['Hydrothermal liquefaction', 'Peptide content', 'TA', 'LCA', 'ASPEN simulation'],
    imageUrls: [tanneryBiodiesel1Img, tanneryBiodiesel2Img],
    imageFits: ['contain', 'cover'], // first picture is a process diagram, shown whole
    imageLabels: ['Hydro Thermal Liquefaction Process'],
    teamLead: 'Farial Orion, Sabbir H Mitul',
    section: 'Waste to Energy',
  },
  {
    id: 'proj-2',
    title: 'Cigarette filter upcycling & turning to thread',
    description:
      'By green solvent extraction process we successfully recycling cigarette filte. Now we developing circular process & yarn systhesis.',
    keyNotes: ['Cellulose acetate', 'Solvent circulation', 'LCA', 'ASPEN simulation'],
    imageUrls: [cigaretteFilter1Img, cigaretteFilter2Img], // photos to be uploaded,
    imageLabels: ['Solvent based recycling process', 'Extracted fiber'],
    teamLead: 'A. R. M. Baizid, Sabbir H Mitul',
    section: 'Polymer & Bio-materials',
  },
  {
    id: 'proj-3',
    title: 'Hill Tack Drinking Water Solution',
    description:
      'We are developing a solar-gravimetric hydro reverse osmosis system for high altitude water purifier for a medium community.',
    keyNotes: ['Reverse Osmosis', 'Zero energy', 'Solar', 'Wind Energy', 'GIS', 'ML mechanical modeling'],
    imageUrls: ['', ''], // photos to be uploaded,
    teamLead: 'Mahjaben Khan, Sabbir H Mitul',
    section: 'Water & Air Solution',
  },
];
