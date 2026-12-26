const entries=[
["medabots-1999-temporadas-1-e-2-pt-pt","Medabots",1999,"Anime","Série","Ação","Robôs, combates e amizade numa aventura japonesa.", "720p",2,"#b75126"],
["megaman-nt-warrior-2002-temporada-1-pt-pt","MegaMan NT Warrior",2002,"Anime","Série","Ação","Aventuras no mundo digital e batalhas entre NetNavis.","",1,"#205ab5"],
["os-smurfs-2011-pt-pt-720p","Os Smurfs",2011,"Live-action","Filme","Comédia","Os pequenos habitantes azuis chegam a uma cidade desconhecida.","720p",0,"#277bb9"],
["ratatui-ratatouille-2007-pt-pt-720p","Ratatui",2007,"Animação","Filme","Comédia","Um improvável cozinheiro sonha conquistar Paris.","720p",0,"#902d57"],
["kubo-e-as-duas-cordas-2016-pt-pt","Kubo e as Duas Cordas",2016,"Animação","Filme","Aventura","Um jovem músico parte numa viagem para descobrir o passado da sua família.","",0,"#25535c"],
["bolt-2008-pt-pt-720p","Bolt",2008,"Animação","Filme","Aventura","Um cão de televisão descobre a aventura no mundo real.","720p",0,"#ad6d23"],
["asterix-o-dominio-dos-deuses-2014-pt-pt-720p","Astérix: O Domínio dos Deuses",2014,"Animação","Filme","Comédia","A aldeia gaulesa resiste a um novo plano romano.","720p",0,"#a64f29"],
["rango-2011-pt-pt-720p","Rango",2011,"Animação","Filme","Aventura","Um camaleão assume um papel inesperado no Oeste.","720p",0,"#a08051"],
["dartacao-e-os-tres-moscaoteiros-2021-pt-pt","Dartacão e os Três Moscãoteiros",2021,"Animação","Filme","Aventura","Uma nova aventura de espadachins e amizade.","",0,"#943756"],
["tintin-e-o-templo-do-sol-1969-pt-pt","Tintin e o Templo do Sol",1969,"Animação","Filme","Aventura","Tintin embarca numa expedição cheia de mistérios.","",0,"#ba8b33"],
["tintin-o-caso-girassol-pt-pt","Tintin — O Caso Girassol",1991,"Animação","Série","Mistério","Uma investigação leva Tintin e os seus amigos a novas aventuras.","",1,"#3e6775"],
["Homem-Aranha-1994-pt-pt","Homem-Aranha",1994,"Animação","Série","Ação","Peter Parker vive aventuras como o herói de Nova Iorque.","",5,"#a33548"],
].map(([id,title,year,type,format,genre,desc,quality,seasons,tone],i)=>({id,title,year,type,format,genre,desc,quality,seasons,tone,i,source:"Tuga Archive",lang:"PT-PT",live:true}));
entries.push(...[
["demo-harry","Harry Potter — Filmes 1–4",2001,"Live-action","Filme","Fantasia","Coleção referenciada na página inicial do Portuganimado original.","1080p",0,"#36464e"],
["demo-doraemon","Doraemon: O Nascimento de Doraemon",1995,"Anime","Filme","Aventura","Registo demonstrativo inspirado na publicação do site original.","1080p",0,"#3658a9"],
["demo-regresso","Doraemon: O Regresso de Doraemon",1998,"Anime","Filme","Aventura","Registo demonstrativo inspirado na publicação do site original.","1080p",0,"#3b83aa"],
["demo-oliver","Campeões: Oliver e Benji — Desafio Europeu",1985,"Anime","Filme","Desporto","Registo demonstrativo inspirado na publicação do site original.","4K",0,"#3b805e"]
].map(([id,title,year,type,format,genre,desc,quality,seasons,tone],i)=>({id,title,year,type,format,genre,desc,quality,seasons,tone,i:12+i,source:"Exemplo do site original",lang:"PT-PT",live:false})));
