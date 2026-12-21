from pathlib import Path
def build():
 p=Path('review.html').read_text()
 d=Path('data.js')
 if not d.exists() or max(Path(n).stat().st_mtime for n in ('features.json','heights.json','globe.json'))>d.stat().st_mtime:d.write_text('const grids='+Path('heights.json').read_text()+', info='+Path('features.json').read_text()+', globe='+Path('globe.json').read_text()+';')
 for name in ('data.js','shaders.js','viewer.js','sound.js'):
  p=p.replace('<script src="'+name+'"></script>','<script>'+Path(name).read_text()+'</script>')
 Path('../Walked-Frame-Review.html').write_text(p)
if __name__=='__main__':build()

