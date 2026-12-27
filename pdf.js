// PDF de la orden (sin internet) para compartirlo.
(function(){
// El logo se carga antes de compartir: iOS exige compartir de inmediato.
let logo=null;const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(img,0,0,256,256);logo=c.toDataURL('image/jpeg',.9)};img.src='verge-logo.png';
function build(o){
 const d=new jspdf.jsPDF({unit:'mm',format:'a4',compress:true}),L=10,W=190;let y=10;
 const font=(bold,size)=>{d.setFont('helvetica',bold?'bold':'normal');d.setFontSize(size)};
 const room=h=>{if(y+h>287){d.addPage();y=14}};
 const split=(v,w)=>d.splitTextToSize(String(v||''),w);
 // Etiqueta seguida del valor sobre una línea; el texto largo pasa a más renglones.
 function field(label,value,x,w,at){font(true,9.5);const lw=d.getTextWidth(label)+2;d.text(label,x,at);font(false,10);const rows=split(value,w-lw-1);(rows.length?rows:['']).forEach((r,i)=>{d.text(r,x+lw+.5,at+i*5);d.line(x+lw,at+i*5+1.2,x+w,at+i*5+1.2)});return Math.max(1,rows.length)*5}
 function pair(a,b){room(10);const h=Math.max(field(a[0],a[1],L,92,y),b?field(b[0],b[1],L+98,92,y):0);y+=h+3}
 function block(label,value,min){font(false,10);const rows=split(value,W-2);while(rows.length<min)rows.push('');room(6+Math.min(rows.length,3)*6);font(true,9.5);d.text(label,L,y);y+=6;font(false,10);rows.forEach(r=>{room(6);d.text(r,L+1,y);d.line(L,y+1.3,L+W,y+1.3);y+=6});y+=1}

 if(logo)d.addImage(logo,'JPEG',62,y-3,11,11);
 font(true,15);d.text('VERGER THOMPSON',logo?76:105,y+5,{align:logo?'left':'center'});y+=13;font(true,11);d.text('SPRAY ORDER / ORDEN DE FUMIGACIÓN',105,y,{align:'center'});y+=8;
 pair(['Orchard / Huerta:',o.orchard],['Date / Fecha:',o.date]);
 pair(['Operator / Operador:',o.operator],['Tractor:',o.tractor]);
 pair(['Sprinkler model / Aspersor:',o.sprinkler],['HA / TANK:',o.hatank]);
 pair(['Hectares treated / Hectáreas tratadas:',o.hectares],['Prepared by / Elaboró:',o.author]);
 block('Calibration and jets / Calibración y chorros (Km/h, RPM, Bars, Speed):',o.calibration,2);
 block('Equipment cleaned and inspected / Equipo limpiado e inspeccionado:',o.equipment,1);

 const widths=[50,28,28,28,28,28];
 function cells(texts,bold,min){font(bold,8.5);const rows=texts.map((v,i)=>split(v,widths[i]-3)),h=Math.max(min,...rows.map(r=>r.length*3.7+3));room(h);let x=L;rows.forEach((r,i)=>{font(bold||i===0,8.5);d.rect(x,y,widths[i],h);d.text(r,x+1.5,y+4);x+=widths[i]});y+=h}
 const five=f=>[1,2,3,4,5].map(f);
 cells(['',...five(i=>'Product / Producto '+i)],true,9);
 cells(['Product name\nNombre del producto',...five(i=>o['p'+i])],false,10);
 cells(['Tank mixing\nMezcla en tanque',...five(i=>o['mix'+i])],false,10);
 cells(['Quantity per hectare\nCantidad por hectárea',...five(i=>o['qty'+i])],false,12);
 cells(['Total product used\nCantidad total utilizada',...five(i=>o['total'+i])],false,11);
 y+=8;
 pair(['Total liters used / Total de litros:',o.liters]);
 pair(['Water source, if nothing at 450 / Fuente de agua:',o.water]);

 room(20);font(true,9.5);d.text('Weather conditions / Condiciones climáticas:',L,y);y+=6;
 [['SOLEADO','Sunny / Soleado'],['NUBLADO','Cloudy / Nublado'],['CALIENTE','Hot / Caliente'],['LLUVIOSO','Rainy / Lluvioso'],['VENTOSO','Windy / Ventoso']].forEach(([v,label],i)=>{const x=L+i*38;d.rect(x,y-3.2,3.6,3.6);if((o.weather||[]).includes(v)){d.line(x,y-3.2,x+3.6,y+.4);d.line(x,y+.4,x+3.6,y-3.2)}font(false,8.5);d.text(label,x+5,y)});y+=8;
 pair(['Temperature / Temperatura (°C):',o.temperature]);
 pair(['Varieties / Variedades:',(o.variety||[]).join(', ')]);
 block('Treated block / Bloque tratado:',o.block,2);
 if(o.notes)block('Instructions / Instrucciones:',o.notes,1);
 room(14);y+=3;font(false,8);
 d.text(['All the information requested is of major importance. Please complete it carefully. Thank you for your cooperation.','Toda la información solicitada es de gran importancia. Por favor, complete cuidadosamente. Gracias por su cooperación.'],105,y,{align:'center'});
 return d;
}
window.sharePdf=async function(order){
 // Los campos que llena el fumigador (totales, clima, temperatura) quedan en blanco.
 const r={...order};(order.products||[]).forEach((x,n)=>{r['p'+(n+1)]=x.name;r['mix'+(n+1)]=x.mix;r['qty'+(n+1)]=x.qty});
 const d=build(r),o=order;
 const plain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9_-]/gi,'_').slice(0,30);
 const name=t('Orden','Order')+'-'+(o.date||today())+'-'+plain(o.orchard)+'.pdf';
 const file=new File([d.output('blob')],name,{type:'application/pdf'});
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
 const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 alert(t('Se descargó ','Downloaded ')+name+'.');
};
})();
