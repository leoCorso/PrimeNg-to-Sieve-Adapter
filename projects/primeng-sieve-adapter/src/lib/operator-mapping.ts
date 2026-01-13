export const operatorMap = new Map<string, string>();
operatorMap.set('startsWith', '_=*');
operatorMap.set('contains', '@=*');
operatorMap.set('endsWith', '_-=*');
operatorMap.set('equals', '==');
operatorMap.set('notEquals', '!=*');
operatorMap.set('in', '=='); // Needs special handle since its just contains with ors
operatorMap.set('lt', '<');
operatorMap.set('lte', '<=');
operatorMap.set('gt', '>');
operatorMap.set('before', '<');
operatorMap.set('after', '>');
operatorMap.set('dateIs', '==');
operatorMap.set('dateBefore', '<')
operatorMap.set('dateAfter', '>')
operatorMap.set('dateIsNot', '!=*')