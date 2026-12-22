'use strict'

// A made basket, playmaking and defensive stops all contribute to MVP.
const statFields=['points','rebounds','assists','steals','blocks','threes','threeAttempts','fieldGoals','fieldGoalAttempts','dunks']
function impact(p){
  const misses=Math.max(0,p.fieldGoalAttempts-p.fieldGoals)
  return Math.round((p.points+1.2*p.rebounds+1.5*p.assists+2*p.steals+2*p.blocks-.5*misses)*10)/10
}
function rankPlayers(entries){
  return [...entries].sort((a,b)=>impact(b)-impact(a)||b.points-a.points||b.assists-a.assists||
    b.steals+b.blocks-a.steals-a.blocks||a.frame-b.frame||a.slot-b.slot)
}
function matchMvp(){
  return rankPlayers(players)[0]
}
function storeCupRound(){
  const round=cup.rounds[cup.index]
  round.result=human.score+'–'+cpu.score
  round.won=human.score>cpu.score
  // Snapshot completed games by round, so revisiting results cannot double-count.
  if(round.stats)return
  round.stats=players.map(p=>({
    frame:p.frame,slot:p.slot,team:p.team,
    ...Object.fromEntries(statFields.map(key=>[key,p[key]]))
  }))
  round.mvp=matchMvp().frame
}
function cupTotals(){
  const totals=new Map()
  for(const round of cup.rounds){
    if(!round.stats)continue
    for(const p of round.stats){
      if(!totals.has(p.frame))totals.set(p.frame,{
        frame:p.frame,slot:p.slot,team:p.team,games:0,mvps:0,
        ...Object.fromEntries(statFields.map(key=>[key,0]))
      })
      const t=totals.get(p.frame)
      t.games++
      if(p.frame===round.mvp)t.mvps++
      for(const key of statFields)t[key]+=p[key]
    }
  }
  return rankPlayers([...totals.values()])
}
function mvpBadge(p,label,total=false){
  const name=roster[p.frame].name
  const team=p.team===localTeam?'Your team':online?'Friend':'CPU'
  return '<span class="mvpBadge" style="--mvp:'+roster[p.frame].color+'">'+
    icon('star')+'<span><small>'+label+'</small><strong title="'+team+'">'+name+'</strong></span>'+
    '<b title="Impact combines scoring, rebounds, assists, steals, blocks and missed shots">'+p.points+' PTS · '+impact(p).toFixed(1)+' IMP'+(total?' · '+p.games+' GP':'')+'</b></span>'
}
function renderMatchMvp(terminalCup){
  const p=matchMvp()
  const mvp=$('#matchMvp')
  mvp.hidden=false
  mvp.innerHTML=mvpBadge(p,'Match MVP')
  if(online)mvp.querySelector('small').textContent='Match MVP · '+room.lastResult.labels[p.team]
  if(terminalCup){
    const leader=cupTotals()[0]
    if(leader)mvp.innerHTML+=mvpBadge(leader,'Cup MVP',true)
  }
}
function showCupLeaderboard(){
  if(!cup)return
  const totals=cupTotals()
  const rows=totals.map((p,i)=>[
    i+1,'<strong style="color:'+roster[p.frame].color+'">'+roster[p.frame].name+'</strong>',
    p.games,p.points,p.rebounds,p.assists,p.steals,p.blocks,
    p.threes+'/'+p.threeAttempts,p.fieldGoals+'/'+p.fieldGoalAttempts,p.mvps,impact(p).toFixed(1)
  ])
  const played=cup.rounds.filter(r=>r.stats).length
  const terminal=played===cup.rounds.length||cup.rounds.some(r=>r.stats&&!r.won)
  const leader=totals[0]
  dialog(terminal?'Cup leaderboard':'Cup standings',
    '<div class="leaderSummary">'+(leader?mvpBadge(leader,terminal?'Cup MVP':'Current leader',true):'')+
    '<span>'+played+' / '+cup.rounds.length+' rounds played</span></div>'+
    table(['#','Player','GP','PTS','REB','AST','STL','BLK','3PT','FG','MVP','IMP'],rows,'cupStats')+
    '<p>Ranked by total impact. Points + 1.2 × rebounds + 1.5 × assists + 2 × steals + 2 × blocks − 0.5 × missed field goals. GP = games played. Includes every completed cup game.</p>')
}
