include "zmv_extension_interface.gs"

class ZmvExtensionAutonumber isclass ZmvExtensionInterface
{
	define int MIN_SIGNALS_AUTOCOUNT = 2;
	define int MAX_SIGNALS_AUTOCOUNT = 200;
	define int MIN_SIGNALS_STEP = -100;
	define int MAX_SIGNALS_STEP = 100;

	bool m_bShowAllContent = false;
	int  m_nAutonumberCount = 10,
		 m_nAutonumberStep = 1;

	void propagateSignalsNumbers(int num, bool forward);

	//#region Print ===================================================================================================
	string GetDebugPref() { return "ExtAutonumber::"; }
	//#endregion Print
	//#region Process ================================================================================================
	// Возвращает первую группу цифр из строки.
	// Если цифр нет, возвращает пустую строку "".
	string getTableNumber(string s)
	{
		string digits = "0123456789";
		int len = s.size();
		int i, start = -1;

		for (i = 0; i < len; i++)
		{
			bool isDigit = Str.Find(digits, s[i, i + 1], 0) >= 0;

			if (isDigit and start < 0)
			{
				start = i;
			}
			else if (!isDigit and start >= 0)
			{
				return s[start, i];     // группа цифр закончилась
			}
		}

		if (start < 0) return "";  // цифр нет

		return s[start, len];      // число стоит в конце строки
	}

	// То же самое, но возвращает int. Если цифр нет, возвращает 0.
	int getTableNumberInt(string s)
	{
		string n = getTableNumber(s);
		if (!n.size()) return 0;
		return Str.ToInt(n);
	}

	// Заменяет первую группу цифр в строке на newNum.
	// Если цифр нет, добавляет newNum в конец.	
	string replaceTableNumber(string s, string newNum)
	{
		string digits = "0123456789";
		int len = s.size();
		int start = -1;
		int end = -1;
		int i;

		for (i = 0; i < len; i++)
		{
			bool isDigit = Str.Find(digits, s[i, i + 1], 0) >= 0;

			if (isDigit and start < 0)
			{
				start = i;
			}
			else if (!isDigit and start >= 0)
			{
				end = i;
				break;
			}
		}

		if (start < 0) return s + newNum; // цифр нет - добавляем в конец

		if (end < 0) end = len;           // число стоит в конце строки

		return s[0, start] + newNum + s[end, len];
	}	

	void propagateSignalsNumbers(bool forward) 
	{		
		int num = getTableNumberInt(m_interface.GetSignal().GetTableString());
		//Print("propagateSignalsNumbers", "num="+num+",forward="+forward);
		propagateSignalsNumbers(num, forward);
	}

    void propagateSignalsNumbers(int num, bool forward)
    {
		string tableString;
		//Print("propagateSignalsNumbers_1", "num="+num+",forward="+forward+",odd="+odd); 
		object nextObject;
		ZmvSignalInterface signal;
		int  i = 0;
		GSTrackSearch thesearch = m_interface.GetSignal().BeginTrackSearch(forward);
		while (true)
		{
			nextObject = thesearch.SearchNext();
			//Print("propagateSignalsNumbers2_"+i, "nextObject="+!!nextObject);
			if (!nextObject) break;
			if (nextObject.isclass(ZmvSignalInterface))
			{
				signal = cast<ZmvSignalInterface>(nextObject);
				if (!signal.SupportsAutoNumbering()) continue;
				//Print("propagateSignalsNumbers3_"+i, "signal="+signal.GetName()+",tableStringOld="+signal.GetTableString()+",num="+num);
				if (forward)
				{
					num = num + m_nAutonumberStep;
				}
				else
				{
					num = num - m_nAutonumberStep;
					if (num < 0) break;
				}

				tableString = replaceTableNumber(signal.GetTableString(), num);
				//Print("propagateSignalsNumbers4", "tableStringNew="+tableString);
				signal.SetTableString(tableString);
				if (++i >= m_nAutonumberCount) break;
			}
		}
    }
	//#endregion Process
	//#region Editor ==================================================================================================
	public string GetOptionalContentForEditor(StringTable ST)
	{
		if (m_bShowAllContent)
		{
			return m_interface.GetPropertyHTML(/*name=*/ST.GetString("autonumber"), /*value=*/"V", /*valueId=*/"autonumber", /*allPref=*/"") + 
				   m_interface.GetPropertyHTML(/*name=*/ST.GetString("autonumber-count"), /*value=*/m_nAutonumberCount, /*valueId=*/"autonumber-count", /*allPref=*/"") +
				   m_interface.GetPropertyHTML(/*name=*/ST.GetString("autonumber-step"),  /*value=*/m_nAutonumberStep, /*valueId=*/"autonumber-step", /*allPref=*/"") +
				   m_interface.GetPropertyHTML(/*name=*/ST.GetString1("autonumber-forward", m_nAutonumberCount), /*value=*/"", /*valueId=*/"autonumber-forward", /*allPref=*/"") +
				   m_interface.GetPropertyHTML(/*name=*/ST.GetString1("autonumber-backward", m_nAutonumberCount), /*value=*/"", /*valueId=*/"autonumber-backward", /*allPref=*/"");
		}
		return	m_interface.GetPropertyHTML(/*name=*/ST.GetString("autonumber"), /*value=*/">", /*valueId=*/"autonumber", /*allPref=*/"");
	}

	public string GetPropertyType(string id)
    {
        if (m_bDebug) Print("GetPropertyType","id="+id);
		if (id == "autonumber-count") return "int,"+MIN_SIGNALS_AUTOCOUNT+","+ MAX_SIGNALS_AUTOCOUNT + ",1";
		if (id == "autonumber-step")  return "int,"+MIN_SIGNALS_STEP+","+ MAX_SIGNALS_STEP + ",1";
		return "";
	}

    public string GetPropertyName(StringTable ST, string id)
    {
        if (m_bDebug) Print("GetPropertyName","id="+id);
		if (id == "autonumber-count")
			return ST.GetString2("param-enter-num", MIN_SIGNALS_AUTOCOUNT, MAX_SIGNALS_AUTOCOUNT);
		if (id == "autonumber-step")
			return ST.GetString2("param-enter-num", MIN_SIGNALS_STEP, MAX_SIGNALS_STEP);
		return "";
	}
	
	public string GetPropertyValue(string id)
	{
		if (id == "autonumber-count") return (string)m_nAutonumberCount;
		if (id == "autonumber-step")  return (string)m_nAutonumberStep;
		return "";
	}

 	public bool LinkPropertyValue(string id)
	{		
		if (id == "autonumber-forward") 	  propagateSignalsNumbers(/*forward=*/true);
		else if (id == "autonumber-backward") propagateSignalsNumbers(/*forward=*/false);
		else if (id == "autonumber")		  m_bShowAllContent = !m_bShowAllContent;
		else return false;

        if (m_bDebug) Print("LinkPropertyValue","id="+id);

		return true;
 	}

	public bool SetPropertyValue(string id, int val)
	{
        if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);
		if (id == "autonumber-count") {	m_nAutonumberCount = val; return true; }
		if (id == "autonumber-step")  {	m_nAutonumberStep  = val; return true; }
		return false;
 	}
	//#endregion Editor
	//#region Properties ==============================================================================================
	public void GetProperties(Soup db)
    {
        if (m_bDebug) Print("GetProperties","");
		db.SetNamedTag("autonumber-count", m_nAutonumberCount);
		db.SetNamedTag("autonumber-step", m_nAutonumberStep);
    }

	public void SetProperties(Soup db)
    {
        if (m_bDebug) Print("SetProperties","");
		m_nAutonumberCount = db.GetNamedTagAsInt("autonumber-count", 10);
		m_nAutonumberStep  = db.GetNamedTagAsInt("autonumber-step", 2);
    }
	//#endregion Properties
};