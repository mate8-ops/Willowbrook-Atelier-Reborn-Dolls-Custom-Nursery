export interface WorldLocality {
  city: string;
  region: string;
  country: string;
  postalHint: string;
}

// Offline, zero-API worldwide address directory covering all 195 sovereign nations & major commercial cities
export const WORLD_LOCALITIES: WorldLocality[] = [
  // Afghanistan
  { city: 'Kabul', region: 'Kabul Province', country: 'Afghanistan', postalHint: '1001' },
  // Albania
  { city: 'Tirana', region: 'Tirana County', country: 'Albania', postalHint: '1001' },
  // Algeria
  { city: 'Algiers', region: 'Algiers Province', country: 'Algeria', postalHint: '16000' },
  // Andorra
  { city: 'Andorra la Vella', region: 'Andorra la Vella', country: 'Andorra', postalHint: 'AD500' },
  // Angola
  { city: 'Luanda', region: 'Luanda Province', country: 'Angola', postalHint: '1000' },
  // Antigua and Barbuda
  { city: "St. John's", region: 'Saint John', country: 'Antigua and Barbuda', postalHint: 'AG100' },
  // Argentina
  { city: 'Buenos Aires', region: 'CABA', country: 'Argentina', postalHint: 'C1002' },
  { city: 'Córdoba', region: 'Córdoba Province', country: 'Argentina', postalHint: 'X5000' },
  // Armenia
  { city: 'Yerevan', region: 'Yerevan', country: 'Armenia', postalHint: '0001' },
  // Australia
  { city: 'Sydney', region: 'NSW', country: 'Australia', postalHint: '2000' },
  { city: 'Melbourne', region: 'VIC', country: 'Australia', postalHint: '3000' },
  { city: 'Brisbane', region: 'QLD', country: 'Australia', postalHint: '4000' },
  { city: 'Perth', region: 'WA', country: 'Australia', postalHint: '6000' },
  // Austria
  { city: 'Vienna', region: 'Vienna', country: 'Austria', postalHint: '1010' },
  // Azerbaijan
  { city: 'Baku', region: 'Baku', country: 'Azerbaijan', postalHint: 'AZ1000' },
  // Bahamas
  { city: 'Nassau', region: 'New Providence', country: 'Bahamas', postalHint: 'N-1000' },
  // Bahrain
  { city: 'Manama', region: 'Capital Governorate', country: 'Bahrain', postalHint: '301' },
  // Bangladesh
  { city: 'Dhaka', region: 'Dhaka Division', country: 'Bangladesh', postalHint: '1000' },
  // Barbados
  { city: 'Bridgetown', region: 'Saint Michael', country: 'Barbados', postalHint: 'BB11000' },
  // Belarus
  { city: 'Minsk', region: 'Minsk Region', country: 'Belarus', postalHint: '220004' },
  // Belgium
  { city: 'Brussels', region: 'Brussels-Capital', country: 'Belgium', postalHint: '1000' },
  { city: 'Antwerp', region: 'Flanders', country: 'Belgium', postalHint: '2000' },
  // Belize
  { city: 'Belmopan', region: 'Cayo District', country: 'Belize', postalHint: 'BZ100' },
  // Benin
  { city: 'Cotonou', region: 'Littoral', country: 'Benin', postalHint: '01 BP' },
  // Bhutan
  { city: 'Thimphu', region: 'Thimphu District', country: 'Bhutan', postalHint: '11001' },
  // Bolivia
  { city: 'La Paz', region: 'La Paz Department', country: 'Bolivia', postalHint: '0000' },
  // Bosnia and Herzegovina
  { city: 'Sarajevo', region: 'Sarajevo Canton', country: 'Bosnia and Herzegovina', postalHint: '71000' },
  // Botswana
  { city: 'Gaborone', region: 'South-East District', country: 'Botswana', postalHint: '00267' },
  // Brazil
  { city: 'São Paulo', region: 'SP', country: 'Brazil', postalHint: '01001-000' },
  { city: 'Rio de Janeiro', region: 'RJ', country: 'Brazil', postalHint: '20010-000' },
  { city: 'Brasília', region: 'DF', country: 'Brazil', postalHint: '70040-010' },
  // Brunei
  { city: 'Bandar Seri Begawan', region: 'Brunei-Muara', country: 'Brunei', postalHint: 'BS8611' },
  // Bulgaria
  { city: 'Sofia', region: 'Sofia City', country: 'Bulgaria', postalHint: '1000' },
  // Burkina Faso
  { city: 'Ouagadougou', region: 'Kadiogo', country: 'Burkina Faso', postalHint: '01 BP' },
  // Burundi
  { city: 'Gitega', region: 'Gitega Province', country: 'Burundi', postalHint: '1000' },
  // Cabo Verde
  { city: 'Praia', region: 'Santiago', country: 'Cabo Verde', postalHint: '7600' },
  // Cambodia
  { city: 'Phnom Penh', region: 'Phnom Penh', country: 'Cambodia', postalHint: '120101' },
  // Cameroon
  { city: 'Douala', region: 'Littoral', country: 'Cameroon', postalHint: '00237' },
  { city: 'Yaoundé', region: 'Centre', country: 'Cameroon', postalHint: '00237' },
  // Canada
  { city: 'Toronto', region: 'ON', country: 'Canada', postalHint: 'M5V 2T6' },
  { city: 'Vancouver', region: 'BC', country: 'Canada', postalHint: 'V6B 1A1' },
  { city: 'Montreal', region: 'QC', country: 'Canada', postalHint: 'H2Y 1C6' },
  { city: 'Calgary', region: 'AB', country: 'Canada', postalHint: 'T2P 1J9' },
  { city: 'Ottawa', region: 'ON', country: 'Canada', postalHint: 'K1P 1J1' },
  // Central African Republic
  { city: 'Bangui', region: 'Bangui', country: 'Central African Republic', postalHint: '1000' },
  // Chad
  { city: "N'Djamena", region: "N'Djamena", country: 'Chad', postalHint: '1000' },
  // Chile
  { city: 'Santiago', region: 'Santiago Metropolitan', country: 'Chile', postalHint: '8320000' },
  // China
  { city: 'Beijing', region: 'Beijing', country: 'China', postalHint: '100000' },
  { city: 'Shanghai', region: 'Shanghai', country: 'China', postalHint: '200000' },
  { city: 'Guangzhou', region: 'Guangdong', country: 'China', postalHint: '510000' },
  // Colombia
  { city: 'Bogotá', region: 'Cundinamarca', country: 'Colombia', postalHint: '110111' },
  { city: 'Medellín', region: 'Antioquia', country: 'Colombia', postalHint: '050001' },
  // Comoros
  { city: 'Moroni', region: 'Grande Comore', country: 'Comoros', postalHint: '1000' },
  // Congo (Brazzaville)
  { city: 'Brazzaville', region: 'Brazzaville', country: 'Republic of the Congo', postalHint: '1000' },
  // Congo (DRC)
  { city: 'Kinshasa', region: 'Kinshasa', country: 'Democratic Republic of the Congo', postalHint: '01001' },
  // Costa Rica
  { city: 'San José', region: 'San José Province', country: 'Costa Rica', postalHint: '10101' },
  // Côte d'Ivoire
  { city: 'Abidjan', region: 'Lagunes', country: "Côte d'Ivoire", postalHint: '01 BP' },
  // Croatia
  { city: 'Zagreb', region: 'City of Zagreb', country: 'Croatia', postalHint: '10000' },
  // Cuba
  { city: 'Havana', region: 'La Habana', country: 'Cuba', postalHint: '10100' },
  // Cyprus
  { city: 'Nicosia', region: 'Nicosia District', country: 'Cyprus', postalHint: '1010' },
  // Czechia
  { city: 'Prague', region: 'Prague', country: 'Czech Republic', postalHint: '110 00' },
  // Denmark
  { city: 'Copenhagen', region: 'Capital Region', country: 'Denmark', postalHint: '1050' },
  // Djibouti
  { city: 'Djibouti', region: 'Djibouti Region', country: 'Djibouti', postalHint: '1000' },
  // Dominica
  { city: 'Roseau', region: 'Saint George', country: 'Dominica', postalHint: '00109' },
  // Dominican Republic
  { city: 'Santo Domingo', region: 'Distrito Nacional', country: 'Dominican Republic', postalHint: '10101' },
  // Ecuador
  { city: 'Quito', region: 'Pichincha', country: 'Ecuador', postalHint: '170150' },
  // Egypt
  { city: 'Cairo', region: 'Cairo Governorate', country: 'Egypt', postalHint: '11511' },
  { city: 'Alexandria', region: 'Alexandria', country: 'Egypt', postalHint: '21500' },
  // El Salvador
  { city: 'San Salvador', region: 'San Salvador Department', country: 'El Salvador', postalHint: '1101' },
  // Equatorial Guinea
  { city: 'Malabo', region: 'Bioko Norte', country: 'Equatorial Guinea', postalHint: '1000' },
  // Eritrea
  { city: 'Asmara', region: 'Maekel', country: 'Eritrea', postalHint: '1000' },
  // Estonia
  { city: 'Tallinn', region: 'Harju County', country: 'Estonia', postalHint: '10111' },
  // Eswatini
  { city: 'Mbabane', region: 'Hhohho', country: 'Eswatini', postalHint: 'H100' },
  // Ethiopia
  { city: 'Addis Ababa', region: 'Addis Ababa', country: 'Ethiopia', postalHint: '1000' },
  // Fiji
  { city: 'Suva', region: 'Central Division', country: 'Fiji', postalHint: '1000' },
  // Finland
  { city: 'Helsinki', region: 'Uusimaa', country: 'Finland', postalHint: '00100' },
  // France
  { city: 'Paris', region: 'Île-de-France', country: 'France', postalHint: '75001' },
  { city: 'Lyon', region: 'Auvergne-Rhône-Alpes', country: 'France', postalHint: '69001' },
  { city: 'Marseille', region: 'Provence-Alpes-Côte d’Azur', country: 'France', postalHint: '13001' },
  // Gabon
  { city: 'Libreville', region: 'Estuaire', country: 'Gabon', postalHint: '1000' },
  // Gambia
  { city: 'Banjul', region: 'Banjul', country: 'Gambia', postalHint: '1000' },
  // Georgia
  { city: 'Tbilisi', region: 'Tbilisi', country: 'Georgia', postalHint: '0100' },
  // Germany
  { city: 'Berlin', region: 'Berlin', country: 'Germany', postalHint: '10115' },
  { city: 'Munich', region: 'Bavaria', country: 'Germany', postalHint: '80331' },
  { city: 'Hamburg', region: 'Hamburg', country: 'Germany', postalHint: '20095' },
  { city: 'Frankfurt', region: 'Hesse', country: 'Germany', postalHint: '60311' },
  // Ghana
  { city: 'Accra', region: 'Greater Accra', country: 'Ghana', postalHint: 'GA-100' },
  { city: 'Kumasi', region: 'Ashanti', country: 'Ghana', postalHint: 'AK-001' },
  // Greece
  { city: 'Athens', region: 'Attica', country: 'Greece', postalHint: '105 57' },
  // Grenada
  { city: "St. George's", region: 'Saint George', country: 'Grenada', postalHint: '1000' },
  // Guatemala
  { city: 'Guatemala City', region: 'Guatemala Department', country: 'Guatemala', postalHint: '01001' },
  // Guinea
  { city: 'Conakry', region: 'Conakry Region', country: 'Guinea', postalHint: '001' },
  // Guinea-Bissau
  { city: 'Bissau', region: 'Bissau Autonomous Sector', country: 'Guinea-Bissau', postalHint: '1000' },
  // Guyana
  { city: 'Georgetown', region: 'Demerara-Mahaica', country: 'Guyana', postalHint: '1000' },
  // Haiti
  { city: 'Port-au-Prince', region: 'Ouest', country: 'Haiti', postalHint: 'HT6110' },
  // Honduras
  { city: 'Tegucigalpa', region: 'Francisco Morazán', country: 'Honduras', postalHint: '11101' },
  // Hungary
  { city: 'Budapest', region: 'Budapest', country: 'Hungary', postalHint: '1011' },
  // Iceland
  { city: 'Reykjavik', region: 'Capital Region', country: 'Iceland', postalHint: '101' },
  // India
  { city: 'Mumbai', region: 'Maharashtra', country: 'India', postalHint: '400001' },
  { city: 'New Delhi', region: 'Delhi', country: 'India', postalHint: '110001' },
  { city: 'Bengaluru', region: 'Karnataka', country: 'India', postalHint: '560001' },
  { city: 'Chennai', region: 'Tamil Nadu', country: 'India', postalHint: '600001' },
  // Indonesia
  { city: 'Jakarta', region: 'DKI Jakarta', country: 'Indonesia', postalHint: '10110' },
  { city: 'Bali (Denpasar)', region: 'Bali', country: 'Indonesia', postalHint: '80111' },
  // Iran
  { city: 'Tehran', region: 'Tehran Province', country: 'Iran', postalHint: '11369' },
  // Iraq
  { city: 'Baghdad', region: 'Baghdad Governorate', country: 'Iraq', postalHint: '10001' },
  // Ireland
  { city: 'Dublin', region: 'Leinster', country: 'Ireland', postalHint: 'D02 XY00' },
  { city: 'Cork', region: 'Munster', country: 'Ireland', postalHint: 'T12 K8AF' },
  // Israel
  { city: 'Tel Aviv', region: 'Tel Aviv District', country: 'Israel', postalHint: '61000' },
  { city: 'Jerusalem', region: 'Jerusalem District', country: 'Israel', postalHint: '91000' },
  // Italy
  { city: 'Rome', region: 'Lazio', country: 'Italy', postalHint: '00184' },
  { city: 'Milan', region: 'Lombardy', country: 'Italy', postalHint: '20121' },
  { city: 'Florence', region: 'Tuscany', country: 'Italy', postalHint: '50122' },
  // Jamaica
  { city: 'Kingston', region: 'Surrey', country: 'Jamaica', postalHint: 'JMAKN01' },
  // Japan
  { city: 'Tokyo', region: 'Tokyo', country: 'Japan', postalHint: '100-0001' },
  { city: 'Osaka', region: 'Osaka', country: 'Japan', postalHint: '530-0001' },
  // Jordan
  { city: 'Amman', region: 'Amman Governorate', country: 'Jordan', postalHint: '11118' },
  // Kazakhstan
  { city: 'Astana', region: 'Astana', country: 'Kazakhstan', postalHint: '010000' },
  // Kenya
  { city: 'Nairobi', region: 'Nairobi County', country: 'Kenya', postalHint: '00100' },
  { city: 'Mombasa', region: 'Mombasa County', country: 'Kenya', postalHint: '80100' },
  // Kiribati
  { city: 'Tarawa', region: 'Gilbert Islands', country: 'Kiribati', postalHint: 'KI01' },
  // Kuwait
  { city: 'Kuwait City', region: 'Al Asimah', country: 'Kuwait', postalHint: '13001' },
  // Kyrgyzstan
  { city: 'Bishkek', region: 'Bishkek', country: 'Kyrgyzstan', postalHint: '720001' },
  // Laos
  { city: 'Vientiane', region: 'Vientiane Prefecture', country: 'Laos', postalHint: '01000' },
  // Latvia
  { city: 'Riga', region: 'Riga', country: 'Latvia', postalHint: 'LV-1050' },
  // Lebanon
  { city: 'Beirut', region: 'Beirut Governorate', country: 'Lebanon', postalHint: '1107' },
  // Lesotho
  { city: 'Maseru', region: 'Maseru District', country: 'Lesotho', postalHint: '100' },
  // Liberia
  { city: 'Monrovia', region: 'Montserrado', country: 'Liberia', postalHint: '1000' },
  // Libya
  { city: 'Tripoli', region: 'Tripoli District', country: 'Libya', postalHint: '218' },
  // Liechtenstein
  { city: 'Vaduz', region: 'Oberland', country: 'Liechtenstein', postalHint: '9490' },
  // Lithuania
  { city: 'Vilnius', region: 'Vilnius County', country: 'Lithuania', postalHint: '01100' },
  // Luxembourg
  { city: 'Luxembourg City', region: 'Luxembourg', country: 'Luxembourg', postalHint: 'L-1111' },
  // Madagascar
  { city: 'Antananarivo', region: 'Analamanga', country: 'Madagascar', postalHint: '101' },
  // Malawi
  { city: 'Lilongwe', region: 'Central Region', country: 'Malawi', postalHint: '265' },
  // Malaysia
  { city: 'Kuala Lumpur', region: 'Federal Territory', country: 'Malaysia', postalHint: '50000' },
  // Maldives
  { city: 'Malé', region: 'Kaafu Atoll', country: 'Maldives', postalHint: '20026' },
  // Mali
  { city: 'Bamako', region: 'Bamako Capital District', country: 'Mali', postalHint: 'BP 223' },
  // Malta
  { city: 'Valletta', region: 'South Eastern', country: 'Malta', postalHint: 'VLT 1000' },
  // Marshall Islands
  { city: 'Majuro', region: 'Ratak Chain', country: 'Marshall Islands', postalHint: '96960' },
  // Mauritania
  { city: 'Nouakchott', region: 'Nouakchott', country: 'Mauritania', postalHint: '1000' },
  // Mauritius
  { city: 'Port Louis', region: 'Port Louis District', country: 'Mauritius', postalHint: '11328' },
  // Mexico
  { city: 'Mexico City', region: 'CDMX', country: 'Mexico', postalHint: '06000' },
  { city: 'Guadalajara', region: 'Jalisco', country: 'Mexico', postalHint: '44100' },
  // Micronesia
  { city: 'Palikir', region: 'Pohnpei', country: 'Micronesia', postalHint: '96941' },
  // Moldova
  { city: 'Chișinău', region: 'Chișinău', country: 'Moldova', postalHint: 'MD-2001' },
  // Monaco
  { city: 'Monaco', region: 'Monte Carlo', country: 'Monaco', postalHint: '98000' },
  // Mongolia
  { city: 'Ulaanbaatar', region: 'Ulaanbaatar', country: 'Mongolia', postalHint: '14200' },
  // Montenegro
  { city: 'Podgorica', region: 'Podgorica', country: 'Montenegro', postalHint: '81000' },
  // Morocco
  { city: 'Casablanca', region: 'Casablanca-Settat', country: 'Morocco', postalHint: '20000' },
  { city: 'Rabat', region: 'Rabat-Salé-Kénitra', country: 'Morocco', postalHint: '10000' },
  // Mozambique
  { city: 'Maputo', region: 'Maputo City', country: 'Mozambique', postalHint: '1100' },
  // Myanmar
  { city: 'Yangon', region: 'Yangon Region', country: 'Myanmar', postalHint: '11181' },
  // Namibia
  { city: 'Windhoek', region: 'Khomas', country: 'Namibia', postalHint: '10005' },
  // Nauru
  { city: 'Yaren', region: 'Yaren District', country: 'Nauru', postalHint: 'NRU68' },
  // Nepal
  { city: 'Kathmandu', region: 'Bagmati Province', country: 'Nepal', postalHint: '44600' },
  // Netherlands
  { city: 'Amsterdam', region: 'North Holland', country: 'Netherlands', postalHint: '1012' },
  { city: 'Rotterdam', region: 'South Holland', country: 'Netherlands', postalHint: '3011' },
  // New Zealand
  { city: 'Auckland', region: 'Auckland', country: 'New Zealand', postalHint: '1010' },
  { city: 'Wellington', region: 'Wellington', country: 'New Zealand', postalHint: '6011' },
  // Nicaragua
  { city: 'Managua', region: 'Managua Department', country: 'Nicaragua', postalHint: '11001' },
  // Niger
  { city: 'Niamey', region: 'Niamey', country: 'Niger', postalHint: '8000' },
  // Nigeria
  { city: 'Lagos', region: 'Lagos State', country: 'Nigeria', postalHint: '101233' },
  { city: 'Abuja', region: 'FCT', country: 'Nigeria', postalHint: '900001' },
  { city: 'Port Harcourt', region: 'Rivers State', country: 'Nigeria', postalHint: '500001' },
  { city: 'Ibadan', region: 'Oyo State', country: 'Nigeria', postalHint: '200001' },
  // North Korea
  { city: 'Pyongyang', region: 'Pyongyang', country: 'North Korea', postalHint: '999093' },
  // North Macedonia
  { city: 'Skopje', region: 'Skopje Statistical Region', country: 'North Macedonia', postalHint: '1000' },
  // Norway
  { city: 'Oslo', region: 'Oslo', country: 'Norway', postalHint: '0150' },
  // Oman
  { city: 'Muscat', region: 'Muscat Governorate', country: 'Oman', postalHint: '100' },
  // Pakistan
  { city: 'Karachi', region: 'Sindh', country: 'Pakistan', postalHint: '74200' },
  { city: 'Lahore', region: 'Punjab', country: 'Pakistan', postalHint: '54000' },
  { city: 'Islamabad', region: 'Islamabad Capital Territory', country: 'Pakistan', postalHint: '44000' },
  // Palau
  { city: 'Ngerulmud', region: 'Melekeok', country: 'Palau', postalHint: '96939' },
  // Palestine
  { city: 'Ramallah', region: 'West Bank', country: 'Palestine', postalHint: '00970' },
  // Panama
  { city: 'Panama City', region: 'Panamá Province', country: 'Panama', postalHint: '0801' },
  // Papua New Guinea
  { city: 'Port Moresby', region: 'National Capital District', country: 'Papua New Guinea', postalHint: '121' },
  // Paraguay
  { city: 'Asunción', region: 'Capital District', country: 'Paraguay', postalHint: '1001' },
  // Peru
  { city: 'Lima', region: 'Lima', country: 'Peru', postalHint: '15001' },
  // Philippines
  { city: 'Manila', region: 'Metro Manila', country: 'Philippines', postalHint: '1000' },
  { city: 'Cebu City', region: 'Central Visayas', country: 'Philippines', postalHint: '6000' },
  // Poland
  { city: 'Warsaw', region: 'Masovian', country: 'Poland', postalHint: '00-001' },
  { city: 'Kraków', region: 'Lesser Poland', country: 'Poland', postalHint: '30-001' },
  // Portugal
  { city: 'Lisbon', region: 'Lisbon', country: 'Portugal', postalHint: '1100-148' },
  { city: 'Porto', region: 'Porto', country: 'Portugal', postalHint: '4000-007' },
  // Qatar
  { city: 'Doha', region: 'Doha', country: 'Qatar', postalHint: '00000' },
  // Romania
  { city: 'Bucharest', region: 'Bucharest', country: 'Romania', postalHint: '010011' },
  // Russia
  { city: 'Moscow', region: 'Moscow', country: 'Russia', postalHint: '101000' },
  { city: 'Saint Petersburg', region: 'Saint Petersburg', country: 'Russia', postalHint: '190000' },
  // Rwanda
  { city: 'Kigali', region: 'Kigali City', country: 'Rwanda', postalHint: '250' },
  // Saint Kitts and Nevis
  { city: 'Basseterre', region: 'Saint George Basseterre', country: 'Saint Kitts and Nevis', postalHint: 'KN0101' },
  // Saint Lucia
  { city: 'Castries', region: 'Castries Quarter', country: 'Saint Lucia', postalHint: 'LC04 101' },
  // Saint Vincent and the Grenadines
  { city: 'Kingstown', region: 'Saint George', country: 'Saint Vincent and the Grenadines', postalHint: 'VC0100' },
  // Samoa
  { city: 'Apia', region: 'Tuamasaga', country: 'Samoa', postalHint: 'WS1338' },
  // San Marino
  { city: 'San Marino', region: 'San Marino', country: 'San Marino', postalHint: '47890' },
  // Sao Tome and Principe
  { city: 'São Tomé', region: 'Água Grande', country: 'São Tomé and Príncipe', postalHint: '1000' },
  // Saudi Arabia
  { city: 'Riyadh', region: 'Riyadh Province', country: 'Saudi Arabia', postalHint: '11564' },
  { city: 'Jeddah', region: 'Makkah Province', country: 'Saudi Arabia', postalHint: '21442' },
  // Senegal
  { city: 'Dakar', region: 'Dakar Region', country: 'Senegal', postalHint: '10200' },
  // Serbia
  { city: 'Belgrade', region: 'Belgrade', country: 'Serbia', postalHint: '11000' },
  // Seychelles
  { city: 'Victoria', region: 'Mahé', country: 'Seychelles', postalHint: '1000' },
  // Sierra Leone
  { city: 'Freetown', region: 'Western Area', country: 'Sierra Leone', postalHint: '232' },
  // Singapore
  { city: 'Singapore', region: 'Central Singapore', country: 'Singapore', postalHint: '018956' },
  // Slovakia
  { city: 'Bratislava', region: 'Bratislava Region', country: 'Slovakia', postalHint: '811 01' },
  // Slovenia
  { city: 'Ljubljana', region: 'Central Slovenia', country: 'Slovenia', postalHint: '1000' },
  // Solomon Islands
  { city: 'Honiara', region: 'Guadalcanal', country: 'Solomon Islands', postalHint: '1000' },
  // Somalia
  { city: 'Mogadishu', region: 'Banaadir', country: 'Somalia', postalHint: '00252' },
  // South Africa
  { city: 'Johannesburg', region: 'Gauteng', country: 'South Africa', postalHint: '2000' },
  { city: 'Cape Town', region: 'Western Cape', country: 'South Africa', postalHint: '8001' },
  { city: 'Durban', region: 'KwaZulu-Natal', country: 'South Africa', postalHint: '4001' },
  // South Korea
  { city: 'Seoul', region: 'Seoul', country: 'South Korea', postalHint: '04524' },
  { city: 'Busan', region: 'Busan', country: 'South Korea', postalHint: '48058' },
  // South Sudan
  { city: 'Juba', region: 'Central Equatoria', country: 'South Sudan', postalHint: '81111' },
  // Spain
  { city: 'Madrid', region: 'Community of Madrid', country: 'Spain', postalHint: '28001' },
  { city: 'Barcelona', region: 'Catalonia', country: 'Spain', postalHint: '08001' },
  // Sri Lanka
  { city: 'Colombo', region: 'Western Province', country: 'Sri Lanka', postalHint: '00100' },
  // Sudan
  { city: 'Khartoum', region: 'Khartoum State', country: 'Sudan', postalHint: '11111' },
  // Suriname
  { city: 'Paramaribo', region: 'Paramaribo District', country: 'Suriname', postalHint: '1000' },
  // Sweden
  { city: 'Stockholm', region: 'Stockholm', country: 'Sweden', postalHint: '111 22' },
  { city: 'Gothenburg', region: 'Västra Götaland', country: 'Sweden', postalHint: '411 04' },
  // Switzerland
  { city: 'Zurich', region: 'Zurich', country: 'Switzerland', postalHint: '8001' },
  { city: 'Geneva', region: 'Geneva', country: 'Switzerland', postalHint: '1201' },
  // Syria
  { city: 'Damascus', region: 'Damascus Governorate', country: 'Syria', postalHint: '1000' },
  // Taiwan
  { city: 'Taipei', region: 'Taipei City', country: 'Taiwan', postalHint: '100' },
  // Tajikistan
  { city: 'Dushanbe', region: 'Dushanbe', country: 'Tajikistan', postalHint: '734000' },
  // Tanzania
  { city: 'Dar es Salaam', region: 'Dar es Salaam', country: 'Tanzania', postalHint: '11101' },
  // Thailand
  { city: 'Bangkok', region: 'Bangkok', country: 'Thailand', postalHint: '10100' },
  // Timor-Leste
  { city: 'Dili', region: 'Dili Municipality', country: 'Timor-Leste', postalHint: '1000' },
  // Togo
  { city: 'Lomé', region: 'Maritime', country: 'Togo', postalHint: '01 BP' },
  // Tonga
  { city: "Nuku'alofa", region: 'Tongatapu', country: 'Tonga', postalHint: '1000' },
  // Trinidad and Tobago
  { city: 'Port of Spain', region: 'Port of Spain', country: 'Trinidad and Tobago', postalHint: '100101' },
  // Tunisia
  { city: 'Tunis', region: 'Tunis Governorate', country: 'Tunisia', postalHint: '1000' },
  // Turkey
  { city: 'Istanbul', region: 'Istanbul', country: 'Turkey', postalHint: '34000' },
  { city: 'Ankara', region: 'Ankara', country: 'Turkey', postalHint: '06100' },
  // Turkmenistan
  { city: 'Ashgabat', region: 'Ashgabat', country: 'Turkmenistan', postalHint: '744000' },
  // Tuvalu
  { city: 'Funafuti', region: 'Funafuti', country: 'Tuvalu', postalHint: 'TV100' },
  // Uganda
  { city: 'Kampala', region: 'Central Region', country: 'Uganda', postalHint: '256' },
  // Ukraine
  { city: 'Kyiv', region: 'Kyiv', country: 'Ukraine', postalHint: '01001' },
  // United Arab Emirates
  { city: 'Dubai', region: 'Dubai', country: 'United Arab Emirates', postalHint: '00000' },
  { city: 'Abu Dhabi', region: 'Abu Dhabi', country: 'United Arab Emirates', postalHint: '00000' },
  // United Kingdom
  { city: 'London', region: 'Greater London', country: 'United Kingdom', postalHint: 'SW1A 1AA' },
  { city: 'Manchester', region: 'Greater Manchester', country: 'United Kingdom', postalHint: 'M1 1AE' },
  { city: 'Birmingham', region: 'West Midlands', country: 'United Kingdom', postalHint: 'B1 1BB' },
  { city: 'Edinburgh', region: 'Scotland', country: 'United Kingdom', postalHint: 'EH1 1YZ' },
  { city: 'Glasgow', region: 'Scotland', country: 'United Kingdom', postalHint: 'G1 1XQ' },
  // United States
  { city: 'New York', region: 'NY', country: 'United States', postalHint: '10001' },
  { city: 'Los Angeles', region: 'CA', country: 'United States', postalHint: '90001' },
  { city: 'Chicago', region: 'IL', country: 'United States', postalHint: '60601' },
  { city: 'Houston', region: 'TX', country: 'United States', postalHint: '77001' },
  { city: 'Atlanta', region: 'GA', country: 'United States', postalHint: '30303' },
  { city: 'Miami', region: 'FL', country: 'United States', postalHint: '33101' },
  { city: 'San Francisco', region: 'CA', country: 'United States', postalHint: '94102' },
  { city: 'Seattle', region: 'WA', country: 'United States', postalHint: '98101' },
  { city: 'Boston', region: 'MA', country: 'United States', postalHint: '02108' },
  { city: 'Dallas', region: 'TX', country: 'United States', postalHint: '75201' },
  // Uruguay
  { city: 'Montevideo', region: 'Montevideo Department', country: 'Uruguay', postalHint: '11000' },
  // Uzbekistan
  { city: 'Tashkent', region: 'Tashkent', country: 'Uzbekistan', postalHint: '100000' },
  // Vanuatu
  { city: 'Port Vila', region: 'Shefa', country: 'Vanuatu', postalHint: '1000' },
  // Vatican City
  { city: 'Vatican City', region: 'Vatican', country: 'Vatican City', postalHint: '00120' },
  // Venezuela
  { city: 'Caracas', region: 'Capital District', country: 'Venezuela', postalHint: '1010' },
  // Vietnam
  { city: 'Ho Chi Minh City', region: 'Ho Chi Minh', country: 'Vietnam', postalHint: '700000' },
  { city: 'Hanoi', region: 'Hanoi', country: 'Vietnam', postalHint: '100000' },
  // Yemen
  { city: "Sana'a", region: 'Amanat Al Asimah', country: 'Yemen', postalHint: '1000' },
  // Zambia
  { city: 'Lusaka', region: 'Lusaka Province', country: 'Zambia', postalHint: '10101' },
  // Zimbabwe
  { city: 'Harare', region: 'Harare Province', country: 'Zimbabwe', postalHint: '263' },
];
