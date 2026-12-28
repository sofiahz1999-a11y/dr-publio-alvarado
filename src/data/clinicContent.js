export const CLINIC_SERVICES = [
  {
    id: 'control-prenatal',
    name: 'Control prenatal',
    shortDesc: 'Seguimiento integral trimestre a trimestre para cuidar tu salud y la de tu bebé.',
    duration: '40 min',
    prepNote: 'Trae tus exámenes de laboratorio y ecografías previas si ya iniciaste control.',
    tag: 'Obstetricia',
  },
  {
    id: 'consulta-ginecologica',
    name: 'Consulta ginecológica',
    shortDesc: 'Evaluación integral, control anual, asesoría anticonceptiva y manejo de trastornos del ciclo.',
    duration: '30 min',
    prepNote: 'Puedes mostrar el resumen de tu calendario "Mi Ciclo" directamente en consulta.',
    tag: 'Ginecología',
  },
  {
    id: 'ecografia',
    name: 'Ecografías',
    shortDesc: 'Ecografía obstétrica, pélvica y transvaginal de alta precisión diagnóstica.',
    duration: '30 min',
    prepNote: 'Para ecografía pélvica abdominal, toma 2 vasos de agua 1 hora antes.',
    tag: 'Diagnóstico',
  },
  {
    id: 'citologia',
    name: 'Citologías',
    shortDesc: 'Tamizaje preventivo esencial para la salud del cuello uterino (Papanicolaou).',
    duration: '25 min',
    prepNote: 'Evitar relaciones sexuales, duchas vaginales u óvulos durante las 48 h previas.',
    tag: 'Prevención',
  },
  {
    id: 'colposcopia',
    name: 'Colposcopias',
    shortDesc: 'Evaluación detallada del cuello uterino con colposcopio para diagnóstico oportuno.',
    duration: '35 min',
    prepNote: 'Agendar fuera de los días de menstruación para mejor visualización.',
    tag: 'Especialidad',
  },
]

export const CYCLE_SYMPTOMS = [
  'Cólicos',
  'Flujo fértil',
  'Sensibilidad mamaria',
  'Dolor de cabeza',
  'Hinchazón',
  'Fatiga',
  'Acné',
  'Náuseas',
  'Dolor lumbar',
  'Antojos',
]

export const CYCLE_MOODS = [
  { id: 'Feliz', emoji: '😊' },
  { id: 'Tranquila', emoji: '🌿' },
  { id: 'Sensible', emoji: '🥺' },
  { id: 'Cansada', emoji: '😴' },
  { id: 'Irritable', emoji: '😤' },
]

export const HEALTH_GUIDES = [
  {
    id: 'guide-pill-missed',
    category: 'Anticonceptivos',
    serviceId: 'consulta-ginecologica',
    readTime: '3 min',
    title: 'Pastillas anticonceptivas: ¿qué hacer si olvidas una dosis?',
    summary:
      'Guía práctica paso a paso según las horas de retraso para mantener tu protección sin pánico.',
    highlights: [
      'Menos de 12 horas de retraso: toma la pastilla olvidada apenas la recuerdes y sigue el resto del blíster a tu hora habitual. La protección se mantiene.',
      'Más de 12 horas de retraso (1 pastilla): tómala de inmediato aunque signifique tomar dos el mismo día, y usa preservativo durante los siguientes 7 días.',
      'Si olvidaste 2 o más pastillas seguidas: consulta con el Dr. Publio Alvarado para recibir indicación personalizada según la semana del blíster.',
      'Consejo clave: usa la alarma diaria de "Mi Ciclo" y marca tu pastilla cada noche para mantener tu racha.',
    ],
    alertNote:
      'Si presentaste vómitos o diarrea intensa dentro de las 3–4 horas posteriores a la toma, la absorción puede disminuir.',
  },
  {
    id: 'guide-prenatal',
    category: 'Embarazo',
    serviceId: 'control-prenatal',
    readTime: '4 min',
    title: 'Control prenatal: qué esperar en cada trimestre',
    summary:
      'Desde la confirmación del embarazo hasta el parto: controles, suplementos y ecografías esenciales.',
    highlights: [
      'Primer trimestre (semanas 1–13): confirmación ecográfica, historia clínica completa, exámenes de laboratorio iniciales y ácido fólico diario.',
      'Segundo trimestre (semanas 14–27): seguimiento de crecimiento fetal, ecografía morfológica (semanas 20–24) y despistaje de diabetes gestacional.',
      'Tercer trimestre (semanas 28–40): controles más frecuentes, vigilancia de presión arterial, posición fetal y plan de parto seguro.',
    ],
    alertNote:
      'Acude de inmediato o comunícate al consultorio ante sangrado vaginal, pérdida de líquido, dolor abdominal fuerte, fiebre, visión borrosa o disminución de movimientos del bebé.',
  },
  {
    id: 'guide-citologia',
    category: 'Prevención',
    serviceId: 'citologia',
    readTime: '3 min',
    title: 'Citología y Colposcopia: cómo prepararte sin nervios',
    summary:
      'Son estudios rápidos, ambulatorios y fundamentales para prevenir enfermedades del cuello uterino.',
    highlights: [
      'Agéndala preferiblemente entre 5 y 10 días después de finalizar tu menstruación.',
      'Durante las 48 horas previas evita relaciones sexuales, óvulos, cremas o duchas vaginales.',
      'El procedimiento dura pocos minutos y te permite retomar tus actividades el mismo día.',
      'Lleva resultados de citologías anteriores si los tienes para llevar un historial comparativo.',
    ],
    alertNote:
      'Se recomienda control anual desde el inicio de la vida sexual o según la pauta personalizada de tu ginecólogo.',
  },
  {
    id: 'guide-cycle',
    category: 'Ginecología',
    serviceId: 'consulta-ginecologica',
    readTime: '4 min',
    title: 'Conoce las 4 fases de tu ciclo menstrual',
    summary:
      'Entender tus cambios hormonales te ayuda a reconocer qué es normal y cuándo vale la pena consultar.',
    highlights: [
      'Menstruación (días 1–5): inicio de cada ciclo. Un ciclo regular suele durar entre 21 y 35 días.',
      'Fase folicular (días 6–13): aumenta el estrógeno, suele subir tu energía y el moco cervical cambia gradualmente.',
      'Ovulación y ventana fértil (alrededor de 14 días antes del próximo período): máxima probabilidad de embarazo.',
      'Fase lútea (últimos 14 días): predomina la progesterona; pueden aparecer sensibilidad mamaria o cambios de ánimo.',
    ],
    alertNote:
      'Consulta si tu sangrado es muy abundante, dura más de 8 días, el dolor impide tus actividades diarias o tus ciclos cambian bruscamente.',
  },
  {
    id: 'guide-eco',
    category: 'Estudios',
    serviceId: 'ecografia',
    readTime: '2 min',
    title: 'Preparación sencilla para tu ecografía',
    summary:
      'Pequeños detalles antes de venir al Centro Profesional Arca para obtener imágenes claras.',
    highlights: [
      'Ecografía pélvica abdominal: bebe 2 a 3 vasos de agua una hora antes y evita orinar justo antes del estudio.',
      'Ecografía transvaginal: requiere vejiga vacía; te indicaremos pasar al baño antes del examen.',
      'Ecografía obstétrica: lleva ropa cómoda de dos piezas y tus estudios previos para comparar el crecimiento del bebé.',
    ],
    alertNote:
      'Todas las ecografías son indoloras, seguras y sin radiación.',
  },
  {
    id: 'guide-red-flags',
    category: 'Ginecología',
    serviceId: 'consulta-ginecologica',
    readTime: '3 min',
    title: 'Señales de alerta: cuándo agendar consulta pronto',
    summary:
      'Tu cuerpo habla: reconocer estos síntomas a tiempo permite tratamientos más rápidos y sencillos.',
    highlights: [
      'Flujo vaginal con mal olor, picazón intensa, ardor o cambio de color inusual.',
      'Dolor pélvico persistente o dolor durante las relaciones sexuales.',
      'Sangrado entre períodos o después de la menopausia.',
      'Retraso menstrual con prueba de embarazo positiva o sospecha de embarazo.',
    ],
    alertNote:
      'Esta guía es educativa y nunca sustituye la valoración médica presencial con el Dr. Publio Alvarado.',
  },
]

export const MESSAGE_TEMPLATES = [
  {
    id: 'tpl-new-year',
    category: 'new_year',
    label: 'Feliz Año Nuevo',
    title: '¡Feliz Año Nuevo te desea el Dr. Publio Alvarado!',
    body: '¡Feliz Año Nuevo, {nombre}! ✨🥂 El Dr. Publio Alvarado y todo el equipo del consultorio te desean un año lleno de salud, paz y bienestar. Recuerda que te acompañamos en cada etapa en el Centro Profesional Arca, 2do Piso (Barquisimeto). ¡Un fuerte abrazo!',
  },
  {
    id: 'tpl-birthday',
    category: 'birthday',
    label: 'Feliz Cumpleaños',
    title: '¡Muy Feliz Cumpleaños, {nombre}!',
    body: '¡Feliz cumpleaños, {nombre}! 🎂💐 De parte del Dr. Publio Alvarado te deseamos un día maravilloso y un nuevo año lleno de salud y alegrías. ¡Gracias por confiar tu cuidado en nuestras manos!',
  },
  {
    id: 'tpl-promo',
    category: 'promotion',
    label: 'Promoción / Jornada',
    title: 'Jornada Especial de Salud Femenina',
    body: '¡Hola {nombre}! 🌸 Este mes tenemos jornada especial en el consultorio del Dr. Publio Alvarado: Consulta ginecológica + Ecografía + Citología previa cita. Atendemos Lunes, Miércoles y Viernes desde las 3:00 PM en el Centro Profesional Arca, 2do Piso. Escríbenos al +58 426-5530059 para reservar tu cupo.',
  },
  {
    id: 'tpl-reminder',
    category: 'reminder',
    label: 'Recordatorio de Cita / Control',
    title: 'Recordatorio de tu control con el Dr. Publio Alvarado',
    body: 'Hola {nombre} 👋 Te saludamos del consultorio del Dr. Publio Alvarado. Te recordamos la importancia de mantener al día tu control ginecológico o prenatal. Consultas Lunes, Miércoles y Viernes a partir de las 3:00 PM (previa cita) en el Centro Profesional Arca, 2do Piso. Agenda fácil desde nuestra app o al +58 426-5530059.',
  },
]
