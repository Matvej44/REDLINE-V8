// Bank axes and crank throws share the XY plane. Z runs along the crankshaft.
export const tau = 2 * Math.PI
export const crankPhases = [0, Math.PI / 2, -Math.PI / 2, Math.PI]
export const radius = 0.32
export const rodLength = 1.04
// Each paired throw serves opposite banks. Choose the power TDC on one of two revolutions.
const revolution = [[0, 1, 1, 0], [0, 1, 0, 0]]
export function motion(angle:number, bank:number, station:number) {
  const axis = bank * Math.PI / 4
  const phase = angle + crankPhases[station] - axis
  const lateral = radius * Math.sin(phase)
  const axial = radius * Math.cos(phase)
  const height = axial + Math.sqrt(rodLength ** 2 - lateral ** 2)
  const cycle = ((phase + revolution[bank === 1 ? 1 : 0][station] * tau) % (2*tau) + 2*tau) % (2*tau)
  return { height, lateral, axial, cycle, tilt:Math.asin(lateral/rodLength) }
}
export function valveLift(cycle:number,intake:boolean){
  const progress = cycle / Math.PI - (intake ? 2 : 1)
  return progress >= 0 && progress <= 1 ? Math.sin(Math.PI * progress) * .105 : 0
}
export const curve = [[800,220],[1800,420],[3000,720],[4200,850],[5200,850],[6200,792],[7000,730],[7300,702],[7600,674],[8500,552]]
export function dyno(rpm:number){
  const i=Math.max(1,curve.findIndex(row=>row[0]>=rpm))
  const [x,y]=curve[i-1], [end,torque]=curve[i]
  const nm=y+(torque-y)*(rpm-x)/(end-x)
  return {torque:Math.round(nm),hp:Math.round(nm*rpm/7121)}
}
