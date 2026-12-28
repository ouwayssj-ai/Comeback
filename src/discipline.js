// Stable indices are shared by the questionnaire, daily log and scheduled worker.
export const slots=[
 ['07:00','12:30','16:30','20:30'],
 ['08:00','12:00','17:00','20:30'],
 ['08:00','12:30','17:00','20:30'],
 ['08:00','12:30','19:30','21:30']
]
export const rituals=[
 [['Pose ton téléphone hors de portée pendant 10 minutes.','Mets les notifications en pause et finis une tâche.','Passe les 10 premières minutes de ta pause sans écran.'],
 ['Mets un minuteur de 2 minutes et commence la tâche que tu repousses.','Découpe une tâche en trois étapes et fais la première.','Choisis une petite tâche en attente et termine-la.'],
 ['Réserve un créneau pour demain et note-le.','Prépare ce dont tu auras besoin demain.','Associe une petite habitude à ton prochain repas et fais-la.'],
 ['Note une chose que tu as réussie aujourd’hui.','Prends une minute pour écrire ce qui compte pour toi.','Note un progrès, même minuscule, de cette semaine.']],
 [['Put your phone out of reach for 10 minutes.','Mute notifications and finish one task.','Spend the first 10 minutes of your break screen-free.'],
 ['Set a 2-minute timer and start something you’ve put off.','Break a task into three steps and take the first.','Finish one small thing on your to-do list.'],
 ['Block out time for tomorrow and write it down.','Set out what you need for tomorrow.','Pair a small habit with your next meal and follow through.'],
 ['Write down one thing you did well today.','Take a minute to write down what matters to you.','Name one small improvement from this week.']]
]
export function ritual(p,date,lang){
 const group=rituals[lang==='en'?1:0][p.barrier??0]
 return group[Math.max(0,Math.round((Date.parse(date)-Date.parse(p.start))/86400000))%group.length]
}
