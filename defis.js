// Les défis du jour, un par date, faits et prouvés par outils/defis.js puis rangés par outils/defis-range.js. Ne pas changer l'ordre : le défi d'une date ne doit pas bouger
// Une ligne : pièces blanches | pièces noires | trois cartes | énergie | premières cartes de la solution (vide : commencer par un coup) | solution du premier tour (outils/defis-solutions.js)
const Defis = (() => {
const LISTE = `
Re1 Pc2 Pf2 Tb7|Pd5 Pa7 Ce7 Pf7 Pg7 Cb8 Re8|crapaud mercenaire bottes|3|bottes|bottes.49>49.43
Re1 Th1 Tc7|Pc5 Ph5 Pa6 Ce7 Pf7 Ta8 Cb8 Re8|tambour palissade rouleau|3|rouleau|rouleau.7>7.63
Rc1 Th1 Cc3 Pe3 Pg3|Pc5 Ph5 Pd6 Pf7 Dd8 Rh8|couronne canon metamorphose|1|metamorphose|metamorphose.18>7.39
Fc1 Rd1 Ta2 Fe2 Pf2|Pd5 Pa6 Pg6 Tg8 Rh8|seisme trahison gel|4|seisme|seisme.8>13.27
Rg1 Fe2 Pa4 Cc4|Pa5 Pg6 Ph6 Pe7 Pf7 Re8 Ff8|verglas bottes echange|3|echange|echange.12.24>26.43
Rg1 Fa3 Fd3 Df3|Ch6 Pb7 Pd7 Ce7 Tb8 Dd8 Re8|duel foudre crapaud|4||>19.46
Rd1 Ce1 Fb2 Pb3 Pe3|Ff5 Pc6 Pf6 Rh8|conversion couronne rouleau|3|conversion|conversion.45>45.53
Ta1 Dd1 Re1 Pc2 Pe5|Tg6 Fb7 Pf7 Fg7 Re8|confusion gel tambour|2|tambour|tambour>3.51
Rc1 Cc3 Fd3 Pd4 Pe5|Pc6 Cd7 Ph7 Dd8 Re8 Ff8|gourde verglas bottes|3|gourde verglas|gourde+verglas.48>19.46
Tb1 Dd1 Re1 Ce2|Fa6 Pf7 Pg7 Ta8 Rg8|trahison foudre canon|3|trahison|trahison.1.56>3.1
Rc1 Da2 Pb3 Cc3 Th4|Ph5 Pg6 Pb7 Pf7 Te8 Rh8|echange conversion rouleau|5|echange|echange.8.18>31.39
Rc1 De3 Pa4 Pf4|Pa5 Pb7 Ce7 Pg7 Ph7 Db8 Rg8|catapulte crapaud couronne|2|catapulte|catapulte.29.53>20.52
Tg1 Rh1 Pf3 Pd4 Ff4|Pc4 Pe6 Ta7 Fe7 Tg7 Rd8|miroir grappin bottes|4|bottes|bottes.29>29.44
Ta1 Re1 De3 Pd4 Pg5|Pf5 Cc6 Ce7 Ph7 Ta8 Rg8|seisme foudre tambour|3||>20.44
Db1 Rg1 Cd2 Ph2 Ch3|Pc4 Pe6 Cd7 Fe7 Fc8 Re8|echange elan mercenaire|3||>1.46
Rg1 Fd2 Tf2 Fd3 Pd4 Pe6|Cf6 Ph6 Cd7 Dd8 Re8|verglas couronne conversion|1||>19.46
Rg1 Dg2 Pf3 Ch3 Pd4|Pb6 Cd7 Fe7 Fc8 Rd8|bottes miroir catapulte|2|bottes|bottes.27>27.44
Rg1 Tb2 De2 Fd3 Ph4|Fb4 Pb6 Cf6 De7 Pf7 Rg8|trahison canon rouleau|4|trahison|trahison.31.53>12.52
Fc1 Re1 Pb2 Pc2 Ce2 Pg2 Df3|Db6 Fd6 Pg7 Rg8|metamorphose bourrasque foudre|4|metamorphose|metamorphose.12>12.26
Dd1 Rg1 Pb2 Tc2 Tf3|Pa5 Pd5 Fa6 Pg6 Dg7 Rg8|tambour gel couronne|2|gel|gel.54>3.35
Re1 Ff1 Pb2 Cc3 Pf4 Th6|Pc4 Pf5 Fd6 Db8 Rg8|bottes catapulte confusion|3|catapulte|catapulte.29.45>5.26
Rg1 Tg2 Ta3 Pe3 Cc7|Ta6 Pe6 Ce7 Rf7 Ff8|grappin miroir echange|2|miroir|miroir.50.59>16.32
Fc1 Rg1 Ta3 Pa4 Pg6 Th6|Fd6 Pb7 Pd7 Tg7 Rg8|verglas trahison gourde|3|trahison|trahison.16.54>2.9
Rg1 Df2 Pg2 Pa4 Pf4 Pg6|Pf5 Ch6 Tc7 Tg7 Rg8|seisme metamorphose rouleau|3|seisme|seisme.8>14.56
Rg1 Pd2 Th2 Db3 Pg4|Cc6 Pc7 Ce7 Fc8 Re8|bottes crapaud bourrasque|4|bottes|bottes.30>30.45
Fc1 Tf1 Rg1 Fg2 Pg3 Ph4|Cc6 Fe7 Pf7 Ph7 Rh8|duel foudre elan|4||>2.9
Ta1 Re1 Pg2 Cf3 Pd4|Pb5 Pc6 Tf7 Pg7 Ph7 Rg8|tambour catapulte trahison|3||>0.56
Rg1 Dg2 Pd4 Ff4|Da4 Pc4 Pb6 Fc6 Pe6 Rd8 Ce8|miroir verglas couronne|2|miroir|miroir.29.38>14.42
Re1 Df3 Pf4 Pg6 Th6|Pa5 Fd6 Cf6 Pd7 Tg7 Rg8|rouleau confusion gel|3||>21.17
Rg1 De2 Tf2 Pf3|Pa4 Pc5 Pd6 Fb7 Fe7 Pf7 Rh8|echange elan grappin|2|echange|echange.6.12>13.15
Fc1 Re1 Ff1 Df3 Pd4 Th6|Db6 Pe6 Tg7 Fc8 Rg8|catapulte bourrasque crapaud|2|catapulte|catapulte.27.51>51.58
Re1 Ce2 Pe3 Pa4 Pg6 Th6|Pa5 Pf5 Ta6 Fd6 Rg8|portail trahison bottes|3|portail|portail.12.45>47.55
Rg1 De2 Tf2 Pa3 Ch3 Pe4|Da5 Pd5 Fe7 Pg7 Rh8|metamorphose conversion rouleau|1||>12.39
Fc1 Rg1 Dc2 Tf2 Pd3 Ph5|Dc3 Pe5 Ta6 Fb7 Rh8|recrue echange canon|2||>13.61
Fc1 Rg1 De2 Fg2 Pd3 Ch3|Dc3 Cc6 Fb7 Pg7 Rh8|confusion crapaud grappin|3||>12.60
Td1 Rg1 Pc2 Fd3 Pe3|Pb6 Cf6 Ta7 Pc7 Pg7 Rg8|miroir bottes gel|3|miroir|miroir.19.26>19.46
Db1 Rg1 Pb2 Fd3 Pe3 Cc7|Ta6 Df6 Pg7 Ff8 Rg8|trahison catapulte duel|4|catapulte|catapulte.20.44>19.55
Rg1 Fe2 Pg2 Pe3 Tf3|Cc6 Pb7 Th7 Rg8|conversion gouffre gourde|3|gouffre|gouffre.54>12.26
Rh1 Fb2 Pg2 Ph2 Pc4 Pe4 Dc6|Pg5 Ta7 Tf7 Rg8|confusion palissade crapaud|3||>42.60
Rg1 Dg3 Pd4 Pg6|Cc2 Tc6 Tg7 Df8 Rg8|bottes couronne seisme|3|seisme|seisme.56>22.23
Df1 Rg1 Pe3|Cb4 Pa5 Pd5 Pg7 Fc8 Rg8|trahison verglas recrue|3|trahison|trahison.20.54>5.61
Rh1 Ta2 Ph2 Cc3 Pb4 Dc7|Ph4 Cb6 Ta7 Fg7 Rg8|grappin gel echange|2|echange|echange.8.50>8.53
Fc1 Tf1 Rg1 Ta2 Cb3|De1 Cd5 Pf7 Pg7 Td8 Rh8|gouffre confusion conversion|2|gouffre|gouffre.62>8.15
Rg1 Pa2 Dd2 Pf2 Th2|Ta5 Pf5 Pe6 Fc8 Dd8 Rg8|seisme adoubement catapulte|2|seisme|seisme.56>11.38
Rg1 Pc2 Pa3 Pe3 Tg3 Pd4 Cd7|Cc6 Pb7 Dc7 Rh8|metamorphose miroir tambour|2|miroir|miroir.51.59>59.53
Rg1 Df2 Cc3 Pa4 Fd6|Pc4 Pa5 Pe6 Tf7 Dc8 Rg8|grappin foudre trahison|3|trahison|trahison.24.44>13.53
Rg1 De2 Pc3 Pd3 Pg4 Ph4|Da5 Cf6 Pg7 Ta8 Rh8|gel bottes duel|2|bottes|bottes.31>31.46
Td1 Rg1 Ta2 Cb3 Pg4|Pc5 Pe5 Fb7 Pf7 Ph7 Rh8|confusion mercenaire catapulte|2|catapulte|catapulte.30.54>8.14
Rg1 Dd3 Tf3 Pg3|Ph5 Cc6 Pe6 Tg6 Pc7 Pg7 Rg8|bourrasque elan conversion|3|elan|elan>19.59,21.61
Dc1 Rg1 Pb2|Pf5 Ph5 Cc6 Pg6 Pb7 Rh8|echange seisme foudre|2||>2.47
Rg1 Pa3 Tb4 Pd4 Ph4 Ce5 Ff5|Pa4 Cc6 Pb7 Rg8|miroir gourde adoubement|2|miroir|miroir.36.45>25.49
Re1 Th1 Pc2 Cc3 Df3 Pf4|Db6 Fd6 Cf6 Pb7 Rg8|trahison confusion couronne|3|trahison|trahison.18.45>21.49
Rg1 Pb2 Dd3 Tf3 Pa5|Tb5 Cf6 Pf7 Pg7 Rg8|elan conversion crapaud|4|elan|elan>19.59,21.23
Rh1 Dd3 Pe3 Tf3 Pd4|Tb5 Pd5 Cc6 Tg6 Dc8 Rg8|echange catapulte rouleau|2||>19.46
Ta1 Rc2 Fg2 Ph2|Cb3 Fg4 Ph6 Pa7 Pc7 Dd7 Rc8|miroir bottes grappin|3|miroir|miroir.14.7>14.49
Fc1 Pa2 Rd2 Fg2 Cd5 Dg6|Fg4 Ta8 Rc8 Dd8|metamorphose trahison verglas|2||>46.42
Rb1 Th1 Fg2 Cd5|Fg4 Pf5 Pb7 Pc7 Ta8 Rc8 Th8|foudre conversion canon|6||>35.41
Fc1 Re1 Ta2 Ph4|Pd5 Pc7 Pf7 Re8 Ff8|portail crapaud mercenaire|3|portail|portail.2.24>8.12
Rf1 Dd2 Pf2 Cc3 Fe7|Pa4 Cc6 Pe6 Tf7 Ta8 Rg8|miroir echange duel|2||>11.38
Rg1 Tg3 Pf4 Tb6|Pa4 Pd5 Tf6 Pb7 Dd7 Fe7 Rh8|couronne catapulte verglas|2|catapulte|catapulte.29.53>22.62
Re1 Pe2 Ca3 Dd3 Pg3|Pb5 Pd5 Dc7 Pe7 Re8 Ff8|tambour foudre trahison|4||>19.46
Tb1 Dc1 Rg1 Pa2|Pe6 Tf6 Fe7 Pg7 Rh8|seisme crapaud bottes|2||>2.58
Rd1 Pa2 Fd2 Te2 Cg5|Pd5 Pb6 Pc7 Dd7 Pf7 Rg8|conversion canon miroir|2|miroir|miroir.38.47>11.18
Rd1 Pa2 Tc2 Dd3 Pg3 Ph4 Cg5|Pg6 Tb7 Ta8 Rg8|elan rouleau grappin|2||>19.46
Tf1 Rg1 Cd2 De2 Pa4|Da5 Pc5 Pb6 Pd7 Fe7 Re8|recrue echange tambour|2|echange|echange.6.12>6.62
Rg1 Pf2 Tg3 Tb4 Ph4 Ff5|Pd5 Pe6 Pb7 Fe7 Rh8|seisme verglas crapaud|2|seisme|seisme.24>26.58
Rg1 Pg2 Cc3 Dd3 Ph4|Cc6 Pe6 Cf6 Pa7 Pg7 Rg8|conversion trahison catapulte|3|trahison|trahison.18.45>19.46
Re1 Th2 Fa3 Pe3 Pg3 Pc4 Pf4|De6 Pg6 Tf8 Rg8|grappin miroir duel|2|miroir|miroir.16.9>15.63
Rg1 Pf2 Fd3 Pa5 Fg5|Cg4 Pf5 Ph5 Pe7 Re8 Ff8|mercenaire bottes echange|2|bottes|bottes.38>19.33
Rg1 Pc2 Ta3 Fd3|Pd5 Ph5 Pg6 Pb7 Pe7 Re8 Ff8|crapaud palissade gel|3|palissade|palissade.50>19.46
Fc1 Re1 Tg2 Ph4 Cb5 Cg5|Ph5 Fe7 Pf7 Dd8 Rg8|conversion pacte catapulte|3|catapulte|catapulte.31.55>2.9
Ta1 Rc1 Th1 Pb2 Ph3 Fg5 Ca8|Dg3 Pb7 Rb8 Cg8|miroir duel trahison|3|miroir|miroir.38.31>31.22
Rd1 Fb2 Da3 Pb3|Pe4 Pa5 Df5 Ph5 Cf6 Pf7 Rg8|portail gourde rouleau|3|portail|portail.9.47>16.61
Ta1 Cg1 Rd2 Pa4 Cd5 Dg6|Fg4 Pf5 Pb7 Rc8 Th8|crapaud adoubement bottes|3|adoubement|adoubement.24>24.41
Dd1 Re1 Pf3 Pg4|Pc6 Fe6 Db7 Ph7 Rc8 Th8|bourrasque elan catapulte|3|catapulte|catapulte.30.54>54.63
Rh1 Tc3 Pd3 Cf3 Df4|Pc6 Pe6 Ph6 Tc7 Fe7 Rd8|gel couronne duel|2|duel|duel.18.50>29.57
Rd1 Fb2 Pe3 Pg3 Da4 Pf4|Pe4 Df5 Pg6 Cd7 Rg8|rouleau trahison miroir|3|miroir|miroir.9.8>24.56
Rg1 Pf2 Pc4 Df4|Pb6 Pe6 Pg6 Pa7 Fe7 Rd8 Cg8|adoubement crapaud seisme|3||>29.57
Ta1 Dd1 Re1 Pa4 Pe5|Ch2 Pa5 Pb6 Cc6 Pe6 Re7|bottes canon metamorphose|2|bottes|bottes.36>3.51
Ta1 Re1 Fe2 Tg2 Ph2 Ff4|Pe7 Ta8 Re8 Ff8 Th8|echange duel conversion|3||>12.33
Rg1 Cd2 Pd3 Pc4 Df4|Da5 Pe6 Ph6 Tc8 Re8 Cg8|mercenaire trahison bourrasque|4|trahison|trahison.19.44>29.53
Dd1 Re1 Fe2 Cf2 Ff4 Pe5|Db7 Ph7 Re8 Ff8 Th8|confusion rouleau gel|3|gel|gel.49>12.39
Dd1 Re1 Pc2 Th2 Ca3 Fg6|Pb6 Ch6 Re7 Dd8 Ff8|bottes foudre couronne|3|bottes|bottes.46>3.27
Rc1 Pb2 Td2 Fg5|Cb4 Db6 Pb7 Rc8 Ff8|miroir catapulte grappin|2|miroir|miroir.38.37>38.29
Dd1 Re1 Th2 Cf3 Pa4|Pa5 Ph5 Ta7 Fb7 Re8 Th8|verglas trahison recrue|3|trahison|trahison.15.63>21.38
Rc1 Da3 Ph3 Pc4|Pe4 Pd6 Pg6 Cd7 Rh8|rouleau bourrasque palissade|2|palissade|palissade.54>16.56
Rc1 Pa2 Pb2 Db3 Th5|Pd6 Fd7 Rc8 Td8|seisme portail gel|2|seisme|seisme.16>39.33
Rc1 Pb2 Th2 Ca3 Fe3 Pc4|Da5 Pe5 Pb7 Td7 Rc8|elan miroir confusion|3|elan|elan>15.63,20.41
Dd1 Re1 Fe2 Tg2 Cb3 Ph4|Pa6 Pc6 Ph6 Rc8 Ff8|duel trahison tambour|4|trahison|trahison.31.42>3.51
Rc1 Td1 Ff1 Th1 Pe2 Pa3 Pc6|Pf6 Tg7 Dd8 Re8|mercenaire bourrasque palissade|2|palissade|palissade.52>7.63
Rc1 Pe2 Db3 Pd3 Fe3 Pc4 Cb5|Fg4 Pb7 Fe7 Rc8|rouleau conversion catapulte|2|catapulte|catapulte.26.50>17.62
Rc1 Fe2 Da4 Pc4 Pe4|Ca6 Db6 Pb7 Rc8|recrue bottes verglas|3|bottes|bottes.26>26.41
Dd1 Re1 Cf3 Fg6|Pa5 Pc5 Ph5 Pb6 Pe6 Re7 Ff8|elan canon trahison|3|elan|elan>3.43,43.50
Rc1 Pa2 Db3 Pe4 Fg5|Pc5 Pa7 Pb7 Pf7 Tb8 Rc8|adoubement bourrasque tambour|2|bourrasque|bourrasque.34>17.23
Ta1 Rg1 Ph2 Cf3 Dc4|Pf6 Th6 Pd7 Pf7 Ta8 Re8|crapaud duel echange|2||>0.56
Td1 Rf1 Fb2 Pg2 Th3 Ph5|Pf5 Pb7 De7 Tf7 Rg8|verglas grappin confusion|4|verglas|verglas.48>3.59
Rc1 Db3 Fe3 Pa4 Pc4|Pe5 Pd6 Fe7 Tg7 Rc8 Cg8|trahison mercenaire miroir|2|miroir|miroir.20.19>19.37
Rc1 Pa2 Td2 Cc3 Da4|Pc5 Db6 Fh6 Rc7|gel tambour bourrasque|4|gel|gel.41>24.48
Pb2 Rc2 Cc3 Da4 Tb8|Pa5 Pc5 Ca6 Pb7 Rc7 Pe7|foudre duel bottes|3|bottes|bottes.57>24.29
Tf1 Rg1 Ca3 Pf4|Cc6 Pf6 Pa7 Pd7 Pf7 Td8 Re8|crapaud metamorphose elan|3|metamorphose|metamorphose.16>5.4
Cb1 Re1 Ph2 Dd5|Cd7 Pe7 Ph7 Dd8 Re8|echange trahison rouleau|3||>35.39
Rf1 Pf2 Cc3 Th3 Fc4 Ph5|Pa5 Ta7 Tf7 Ph7 Rg8|miroir conversion adoubement|3|conversion|conversion.53>23.22
Td1 Rf1 Pa2 Fb2 Pf2 Pf3 Th3|Cf6 Ta7 Tf8 Rg8|bourrasque duel bottes|3|bottes|bottes.23>23.38
Cb1 Re1 Dc4 Pf4|Ph5 Pa6 Pf6 Pd7 Ta8 Fc8 Re8|gel catapulte elan|2||>26.62
Rc1 Cg1 Da4 Pf4|Th1 Pd6 Pf6 Pf7 Tb8 Rc8|trahison crapaud metamorphose|3||>24.42
Re1 Pd2 Pf2 Pg2 Fd3 Pf3 Th3|Pc6 Ph7 Tf8 Rg8|canon miroir foudre|4|miroir|miroir.19.18>19.26
Rb1 Ff1 Tb2 Tg3 Pf4|Pe4 Pd5 Fe6 Pc7 Te7 Rc8|couronne conversion bourrasque|3|couronne bourrasque|couronne.29+bourrasque.35>5.40
Rg1 Ta2 De2 Ph2 Pa4 Cc4 Pf4|Pa5 Th6 Td8 Rf8|bottes duel catapulte|3|catapulte|catapulte.29.45>12.52
Rd1 Pa2 Db3|Cc6 Cf6 Tb7 Pc7 Pg7 Db8 Rc8|trahison echange elan|5||>17.23
Dd1 Re1 Cc3 Ce5|Pf5 Pb7 Fe7 Th7 Fc8 Dd8 Re8|rouleau foudre grappin|4|grappin|grappin.55>3.39
Rc1 Ff1 Tb2 Cc2 Fa3 Tg3|Pa6 Da7 Pc7 Tf7 Rc8|couronne canon miroir|2||>5.23
Rb1 Da2 Pg2 Fd3 Fe3 Pb4 Pf4|Fa6 Tg6 Tb7 Rb8|adoubement catapulte confusion|4|catapulte|catapulte.29.53>53.61
Rd1 Ff1 Fa3 Pc3 Tg3 Ph4|Pb5 Pf5 Tb7 Pc7 Rc8|bottes trahison duel|3||>22.62
Re1 Pc2 Pg2 Pf3 Cd5 De5|Dc5 Pe7 Fc8 Rd8 Ff8|gel seisme verglas|3|gel|gel.34>36.50
Rd1 Db3 Pe3 Th3|Pe4 Ph5 Cc6 Fd6 Pc7 Rc8 Tg8|foudre trahison pacte|3|trahison|trahison.23.62>17.57
Dd1 Re1 Pe2 Pf2 Ph2 Pg4|Pc6 Pe6 Pg7 Re8 Th8|confusion trahison catapulte|3|trahison|trahison.12.44>3.51
Rb1 Tb2 Pg2 Pf4 Pe5|Fa6 Pe6 Tg6 Cc7 Ce7 Rc8|crapaud canon bottes|2|bottes|bottes.9>9.41
Rb1 Td2 Ce2 Db3 Tg3|Pf5 Fd6 Da7 Tb7 Te7 Rb8|seisme duel elan|3|elan|elan>11.10,22.62
Rf1 Fg2 Db3 Pe3 Pc4 Pf4|Pa6 Pd7 Tb8 Fc8 Rd8|tambour bottes recrue|4|tambour|tambour>17.62
`.trim().split('\n'), DEBUT = 20815; // 28 décembre 2026
const jour = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); // le même numéro partout, à la date du joueur
const lit = s => { const [c, m] = s.split('>'); return [c ? c.split('+').map(x => { const [k, ...i] = x.split('.'); return [k, ...i.map(Number)]; }) : [], m.split(',').map(x => { const [a, d] = x.split('.').map(Number); return { a, d }; })]; }; // 'bottes.49>49.43' : cartes et leurs cases, puis coups
const du = j => { const [b, n, cartes, energie, indice, sol] = LISTE[((j - DEBUT) % LISTE.length + LISTE.length) % LISTE.length].split('|'); return { b, n, cartes: cartes.split(' '), energie: +energie, indice: indice ? indice.split(' ')[0] : '', solution: sol ? lit(sol) : null }; };
function partie(j) { // la position toute prête
  const D = du(j), E = Core.nouveau({ graine: 7, roi: ((j % 4) + 4) % 4 }), pose = (l, c) => l.split(' ').forEach(s => { const i = s.charCodeAt(1) - 97 + (s[2] - 1) * 8; E.b[i] = { id: ++E.ids, t: s[0], c, m: 1 }; }); E.b.fill(null); pose(D.b, 0); pose(D.n, 1); E.defi = 1;
  Object.assign(E.j[0], { energie: D.energie, main: D.cartes.slice(), pioche: [], defausse: [], morts: [] }); Object.assign(E.j[1], { energie: 0, main: [], pioche: [], defausse: [], morts: [], reliques: [] }); return E; }
return { LISTE, jour, du, partie };
})();
if (typeof module !== 'undefined') module.exports = Defis;
