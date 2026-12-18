import io
import os

from flask import Flask, request, render_template, send_file
from werkzeug.utils import secure_filename
import pandas as pd
import numpy as np
import scipy.stats as stats
import datetime

app = Flask(__name__)

# Google Analytics is off unless GA_ID is set in the environment (e.g. GA_ID=G-XXXXXXXXXX)
@app.context_processor
def inject_ga_id():
    return {"ga_id": os.environ.get("GA_ID", "")}

@app.route("/")

@app.route("/home")
def home():
    return render_template("home.html")

# Erase the forms
@app.route("/home_bin_simulation", methods=['POST','GET'])
def home_bin_simulation():
    dropdown_list = ['Two-Tailed','Single-Tailed']
    return render_template("home_bin_simulation.html",dropdown_list = dropdown_list)

@app.route("/home_bin_simulation_withgain", methods=['POST','GET'])
def home_bin_simulation_withgain():
    dropdown_list = ['Two-Tailed','Single-Tailed']
    return render_template("home_bin_simulation_withgain.html",dropdown_list = dropdown_list)

@app.route("/home_bin_validation", methods=['POST','GET'])
def home_bin_validation():
    dropdown_list = ['Two-Tailed','Single-Tailed']
    return render_template("home_bin_validation.html",dropdown_list = dropdown_list)

@app.route("/home_cont_simulation", methods=['POST','GET'])
def home_cont_simulation():
    dropdown_list = ['Two-Tailed','Single-Tailed']
    return render_template("home_cont_simulation.html",dropdown_list = dropdown_list)

@app.route("/home_cont_simulation_withgain", methods=['POST','GET'])
def home_cont_simulation_withgain():
    dropdown_list = ['Two-Tailed','Single-Tailed']
    return render_template("home_cont_simulation_withgain.html",dropdown_list = dropdown_list)

@app.route("/home_cont_validation", methods=['POST','GET'])
def home_cont_validation():
    dropdown_list = ['Two-Tailed','Single-Tailed']
    return render_template("home_cont_validation.html",dropdown_list = dropdown_list)

@app.route("/home_bmk_generator", methods=['POST','GET'])
def home_bmk_generator():
    dropdown_list = ['BIGEPOCH','EPOCH']
    return render_template("home_bmk_generator.html",dropdown_list = dropdown_list)

# Runs the binary simulation without gain
@app.route("/result_bin_simulation", methods=['POST','GET'])
def result_bin_sim():
    output = request.form.to_dict()

    if output["calls"]:
        ax = output["calls"].replace(',','').replace('.','')
        calls = float(ax)
    else:
        calls = 0

    if output["offcr"]:
        ax = output["offcr"].replace('%','').replace(',','.')
        offcr = float(ax)/100
    else:
        offcr = 0

    if calls == '' or calls == 0 or offcr == '' or offcr == 0:
        return render_template("home_bin_simulation.html",dropdown_list = ['Two-Tailed','Single-Tailed'])
    else:

        testtype = output["testtype"]

        if testtype == 'Two-Tailed':
            ttype = 2
        else:
            ttype = 1

        if ttype == 2:
            pvalfilter = 0.1
        else:
            pvalfilter = 0.05

        lgain = [1.02,1.025,1.03,1.035,1.04,1.045,1.05,1.055,1.06]
        lbmk = [0.8,0.7,0.6,0.5]
        lgainlb = ['2%','2.5%','3%','3.5%','4%','4.5%','5%','5.5%','6%']
        lbmklb = ['80/20','70/30','60/40','50/50']

        lresultline = []
        lresultreg = []

        for x in range(len(lbmk)):

            for y in range(len(lgain)):

                scenario = f'Bmk:{lbmklb[x]} @ {lgainlb[y]} gain'

                bmkoff = 1-lbmk[x]

                psp = (calls*lbmk[x]*((offcr*lgain[y]))+((calls*bmkoff)*offcr))/calls
                se = np.sqrt(psp*(1-psp)*((1/(calls*lbmk[x]))+(1/(calls*bmkoff))))
                zscr = abs((offcr*lgain[y])-offcr)/se
                pv = round((1-stats.norm.cdf(zscr,scale=1))*ttype,3)

                lresultline.extend([scenario,calls,round(se,5),round(zscr,3),f'{round(offcr*100,2)}%',pv])

                if pv < pvalfilter:
                    lresultreg.append(lresultline)

                lresultline = []

        df = pd.DataFrame(lresultreg,columns = ['Scenario','Calls','Standard Error','Z-score','Off CR','pValue'])

        ct = df[df['pValue'] < pvalfilter].shape[0]

        scen_summary = f"""Results for {testtype.lower()} test: {ct} available scenarios for {int(calls)} calls and {round(offcr*100,2)}% CR with pvalue < {pvalfilter}."""
        scenarios = df[df['pValue'] < pvalfilter][['Scenario','Standard Error','Z-score','pValue']]

        return render_template("result_bin_simulation.html",scen_summary = scen_summary,
                                columns=scenarios.columns.to_list(),rows=scenarios.to_dict(orient='records'))

# Runs the binary simulation with gain
@app.route("/result_bin_simulation_withgain", methods=['POST','GET'])
def result_bin_sim_withgain():
    output = request.form.to_dict()

    if output["calls"]:
        ax = output["calls"].replace(',','').replace('.','')
        calls = float(ax)
    else:
        calls = 0

    if output["offcr"]:
        ax = output["offcr"].replace('%','').replace(',','.')
        offcr = float(ax)/100
    else:
        offcr = 0

    if output["gain"]:
        ax = output["gain"].replace('%','').replace(',','.')
        gain = 1+(float(ax)/100)
    else:
        gain = 0

    if calls == '' or calls == 0 or offcr == '' or offcr == 0 or gain == '' or gain == 0:
        return render_template("home_bin_simulation_withgain.html",dropdown_list = ['Two-Tailed','Single-Tailed'])
    else:

        testtype = output["testtype"]

        if testtype == 'Two-Tailed':
            ttype = 2
        else:
            ttype = 1

        if ttype == 2:
            pvalfilter = 0.1
        else:
            pvalfilter = 0.05

        lbmk = [0.8,0.7,0.6,0.5]
        lbmklb = ['80/20','70/30','60/40','50/50']

        lresultline = []
        lresultreg = []

        for x in range(len(lbmk)):

            scenario = f'Bmk:{lbmklb[x]} @ {ax}% gain'

            bmkoff = 1-lbmk[x]

            psp = (calls*lbmk[x]*((offcr*gain))+((calls*bmkoff)*offcr))/calls
            se = np.sqrt(psp*(1-psp)*((1/(calls*lbmk[x]))+(1/(calls*bmkoff))))
            zscr = abs((offcr*gain)-offcr)/se
            pv = round((1-stats.norm.cdf(zscr,scale=1))*ttype,3)

            lresultline.extend([scenario,calls,round(se,5),round(zscr,3),f'{round(offcr*100,2)}%',pv])

            if pv < pvalfilter:
                lresultreg.append(lresultline)

            lresultline = []

        df = pd.DataFrame(lresultreg,columns = ['Scenario','Calls','Standard Error','Z-score','Off CR','pValue'])

        ct = df[df['pValue'] < pvalfilter].shape[0]

        scen_summary = f"""Results for {testtype.lower()} test: {ct} available scenarios for {int(calls)} calls, {round(offcr*100,2)}% CR and estimated gain of {ax}% with pvalue < {pvalfilter}."""
        scenarios = df[df['pValue'] < pvalfilter][['Scenario','Standard Error','Z-score','pValue']]

        return render_template("result_bin_simulation_withgain.html",scen_summary = scen_summary,
                                columns=scenarios.columns.to_list(),rows=scenarios.to_dict(orient='records'))

# Runs the binary validation
@app.route("/result_bin_validation", methods=['POST','GET'])
def result_bin_val():
    output = request.form.to_dict()

    if output["Oncalls"]:
        ax = output["Oncalls"].replace(',','').replace('.','')
        Oncalls = float(ax)
    else:
        Oncalls = 0

    if output["Offcalls"]:
        ax1 = output["Offcalls"].replace(',','').replace('.','')
        Offcalls = float(ax1)
    else:
        Offcalls = 0

    if output["Oncr"]:
        ax2 = output["Oncr"].replace('%','').replace(',','.')
        Oncr = float(ax2)/100
    else:
        Oncr = 0

    if output["Offcr"]:
        ax3 = output["Offcr"].replace('%','').replace(',','.')
        Offcr = float(ax3)/100
    else:
        Offcr = 0

    if Oncalls == 0 or Offcalls == 0 or Oncr == 0 or Offcr == 0:
        return render_template("home_bin_validation.html",dropdown_list = ['Two-Tailed','Single-Tailed'])
    else:

        testtype = output["testtype"]

        if testtype == 'Two-Tailed':
            ttype = 2
        else:
            ttype = 1

        if ttype == 2:
            pvalfilter = 0.1
        else:
            pvalfilter = 0.05

        psp = ((Oncalls*Oncr)+(Offcalls*Offcr))/(Oncalls+Offcalls)
        se = np.sqrt(psp*(1-psp)*((1/(Oncalls))+(1/(Offcalls))))
        zscr = (Oncr-Offcr)/se
        # Two-tailed: H1 ON != OFF. Single-tailed: H1 ON > OFF (a worse ON never passes).
        if ttype == 2:
            pv = round(2*(1-stats.norm.cdf(abs(zscr))),3)
        else:
            pv = round(1-stats.norm.cdf(zscr),3)

        if pv < pvalfilter:
            pvresult = 'pass'
        else:
            pvresult = 'fails'

        valid_summary = f'Pvalue: {pv}. The conditions informed {pvresult} the {testtype.lower()} pvalue test.'

        return render_template("result_bin_validation.html",valid_summary = valid_summary)

# Runs the continuous simulation without gain estimate
@app.route("/result_cont_simulation", methods=['POST','GET'])
def result_cont_simulation():
    output = request.form.to_dict()

    if output["calls"]:
        ax = output["calls"].replace(',','').replace('.','')
        calls = float(ax)
    else:
        calls = 0

    if output["offrevcall"]:
        ax = output["offrevcall"].replace(',','.')
        offcr = float(ax)
    else:
        offcr = 0

    if output["stddevoffrevcall"]:
        ax = output["stddevoffrevcall"].replace(',','.')
        stdrev = float(ax)
    else:
        stdrev = 0

    if calls == '' or calls == 0 or offcr == '' or offcr == 0 or stdrev == '' or stdrev == 0:
        return render_template("home_cont_simulation.html",dropdown_list = ['Two-Tailed','Single-Tailed'])
    else:

        testtype = output["testtype"]

        if testtype == 'Two-Tailed':
            ttype = 2
        else:
            ttype = 1

        if ttype == 2:
            pvalfilter = 0.1
        else:
            pvalfilter = 0.05

        lgain = [1.02,1.025,1.03,1.035,1.04,1.045,1.05,1.055,1.06]
        lbmk = [0.8,0.7,0.6,0.5]
        lgainlb = ['2%','2.5%','3%','3.5%','4%','4.5%','5%','5.5%','6%']
        lbmklb = ['80/20','70/30','60/40','50/50']

        lresultline = []
        lresultreg = []

        for x in range(len(lbmk)):

            for y in range(len(lgain)):

                scenario = f'Bmk:{lbmklb[x]} @ {lgainlb[y]} gain'

                callson = calls*lbmk[x]
                callsoff = calls-callson

                se = np.sqrt((pow(stdrev,2)/callson)+(pow(stdrev,2)/callsoff))
                zscr = abs((offcr*lgain[y])-offcr)/se
                pv = round((1-stats.norm.cdf(zscr,scale=1))*ttype,3)

                lresultline.extend([scenario,calls,round(se,3),round(zscr,3),round(offcr,2),pv])

                if pv < pvalfilter:
                    lresultreg.append(lresultline)

                lresultline = []

        df = pd.DataFrame(lresultreg,columns = ['Scenario','Calls','Standard Error','Z-score','Off rev/call','pValue'])

        ct = df[df['pValue'] < pvalfilter].shape[0]

        scen_summary = f"""Results for {testtype.lower()} test: {ct} available scenarios for {int(calls)} calls and {round(offcr,2)} rev/call
                        with pvalue < {pvalfilter}."""

        scenarios = df[df['pValue'] < pvalfilter][['Scenario','Standard Error','Z-score','pValue']]

        return render_template("result_cont_simulation.html",scen_summary = scen_summary,
                                columns=scenarios.columns.to_list(),rows=scenarios.to_dict(orient='records'))

# Runs the continuous simulation with gain estimate
@app.route("/result_cont_simulation_withgain", methods=['POST','GET'])
def result_cont_simulation_withgain():
    output = request.form.to_dict()

    if output["calls"]:
        ax = output["calls"].replace(',','').replace('.','')
        calls = float(ax)
    else:
        calls = 0

    if output["offrevcall"]:
        ax = output["offrevcall"].replace(',','.')
        offcr = float(ax)
    else:
        offcr = 0

    if output["stddevoffrevcall"]:
        ax = output["stddevoffrevcall"].replace(',','.')
        stdrev = float(ax)
    else:
        stdrev = 0

    if output["gain"]:
        ax = output["gain"].replace('%','').replace(',','.')
        gain = 1+(float(ax)/100)
    else:
        gain = 0

    if calls == '' or calls == 0 or offcr == '' or offcr == 0 or stdrev == '' or stdrev == 0 or gain == '' or gain == 0:
        return render_template("home_cont_simulation_withgain.html",dropdown_list = ['Two-Tailed','Single-Tailed'])
    else:

        testtype = output["testtype"]

        if testtype == 'Two-Tailed':
            ttype = 2
        else:
            ttype = 1

        if ttype == 2:
            pvalfilter = 0.1
        else:
            pvalfilter = 0.05

        lbmk = [0.8,0.7,0.6,0.5]
        lbmklb = ['80/20','70/30','60/40','50/50']

        lresultline = []
        lresultreg = []

        for x in range(len(lbmk)):

            scenario = f'Bmk:{lbmklb[x]} @ {ax}% gain'

            callson = calls*lbmk[x]
            callsoff = calls-callson

            se = np.sqrt((pow(stdrev,2)/callson)+(pow(stdrev,2)/callsoff))
            zscr = abs((offcr*gain)-offcr)/se
            pv = round((1-stats.norm.cdf(zscr,scale=1))*ttype,3)

            lresultline.extend([scenario,calls,round(se,3),round(zscr,3),round(offcr,2),pv])

            if pv < pvalfilter:
                lresultreg.append(lresultline)

            lresultline = []

        df = pd.DataFrame(lresultreg,columns = ['Scenario','Calls','Standard Error','Z-score','Off rev/call','pValue'])

        ct = df[df['pValue'] < pvalfilter].shape[0]

        scen_summary = f"""Results for {testtype.lower()} test: {ct} available scenarios for {int(calls)} calls, {round(offcr,2)} rev/call and {ax}% estimated gain
                        with pvalue < {pvalfilter}."""

        scenarios = df[df['pValue'] < pvalfilter][['Scenario','Standard Error','Z-score','pValue']]

        return render_template("result_cont_simulation_withgain.html",scen_summary = scen_summary,
                                columns=scenarios.columns.to_list(),rows=scenarios.to_dict(orient='records'))

# Runs the continuous validation
@app.route("/result_cont_validation", methods=['POST','GET'])
def result_cont_validation():
    output = request.form.to_dict()

    if output["Oncalls"]:
        ax = output["Oncalls"].replace(',','').replace('.','')
        Oncalls = float(ax)
    else:
        Oncalls = 0

    if output["Offcalls"]:
        ax1 = output["Offcalls"].replace(',','').replace('.','')
        Offcalls = float(ax1)
    else:
        Offcalls = 0

    if output["Onrevcall"]:
        ax2 = output["Onrevcall"].replace(',','.')
        Onrevcall = float(ax2)
    else:
        Onrevcall = 0

    if output["Offrevcall"]:
        ax3 = output["Offrevcall"].replace(',','.')
        Offrevcall = float(ax3)
    else:
        Offrevcall = 0

    if output["Onstdrevcall"]:
        ax2 = output["Onstdrevcall"].replace(',','.')
        Onstdrevcall = float(ax2)
    else:
        Onstdrevcall = 0

    if output["Offstdrevcall"]:
        ax3 = output["Offstdrevcall"].replace(',','.')
        Offstdrevcall = float(ax3)
    else:
        Offstdrevcall = 0

    if Oncalls == 0 or Offcalls == 0 or Onrevcall == 0 or Offrevcall == 0 or Onstdrevcall == 0 or Offstdrevcall == 0:
        return render_template("home_cont_validation.html",dropdown_list = ['Two-Tailed','Single-Tailed'])
    else:

        testtype = output["testtype"]

        if testtype == 'Two-Tailed':
            ttype = 2
        else:
            ttype = 1

        if ttype == 2:
            pvalfilter = 0.1
        else:
            pvalfilter = 0.05

        se = np.sqrt((pow(Onstdrevcall,2)/Oncalls)+(pow(Offstdrevcall,2)/Offcalls))
        zscr = (Onrevcall-Offrevcall)/se
        # Two-tailed: H1 ON != OFF. Single-tailed: H1 ON > OFF (a worse ON never passes).
        if ttype == 2:
            pv = round(2*(1-stats.norm.cdf(abs(zscr))),3)
        else:
            pv = round(1-stats.norm.cdf(zscr),3)

        if pv < pvalfilter:
            pvresult = 'pass'
        else:
            pvresult = 'fails'

        valid_summary = f'Pvalue: {pv}. The conditions informed {pvresult} the {testtype.lower()} pvalue test.'

        return render_template("result_cont_validation.html",valid_summary = valid_summary)

@app.route('/result_bmk_generator',  methods=['POST','GET'])
def result_bmk_generator():
    output = request.form.to_dict()

    if output["Interval"]:
        ax = output["Interval"]
        Interval = float(ax)
    else:
        Interval = 0

    if output["PcOn"]:
        ax1 = output["PcOn"].replace('%','').replace(',','.')
        PcOn = float(ax1)/100
    else:
        PcOn = 0

    if output["ConfigStDt"]:
        ConfigStDt = datetime.datetime.strptime(f"{output['ConfigStDt']} 00:00:00",'%Y-%m-%d %H:%M:%S')
    else:
        ConfigStDt = 0

    if output["PlStDt"]:
        PlStDt = datetime.datetime.strptime(f"{output['PlStDt']} 00:00:00",'%Y-%m-%d %H:%M:%S')
    else:
        PlStDt = 0

    if output["PlEndDt"]:
        PlEndDt = datetime.datetime.strptime(f"{output['PlEndDt']} 00:00:00",'%Y-%m-%d %H:%M:%S')
    else:
        PlEndDt = 0

    if output["FlName"]:
        FlName = output["FlName"]
    else:
        FlName = 0

    if Interval == 0 or PcOn == 0 or ConfigStDt == 0 or PlStDt == 0 or PlEndDt == 0 or FlName == 0:
        return render_template("home_bmk_generator.html",dropdown_list = ['BIGEPOCH','EPOCH'])
    else:

        offpc = 1-PcOn
        # Initialize the dataframe
        dfbench = pd.DataFrame(columns=['DtStart','DtEnd','On_Off'])

        # Initialize the vectors
        lstart = []
        lend = []
        lbmk = []

        # Set the end of the loop
        endloop = PlEndDt

        # Create the first record
        dtstart = ConfigStDt
        dtend = dtstart+datetime.timedelta(minutes=Interval*PcOn)+datetime.timedelta(seconds=-1)
        bmk = 1

        lstart.append(str(dtstart))
        lend.append(str(dtend))
        lbmk.append(bmk)

        tp_bmk = output["testtype"]

        # Create the rest of the dataframe
        if tp_bmk == 'BIGEPOCH':

            while dtstart < endloop:

                dtstart = dtend+datetime.timedelta(seconds=1)

                # It checks the value already loaded from the last iteration into bmk variable to switch between 1 and 0
                if bmk == 1:
                    dtend = dtstart+datetime.timedelta(minutes=Interval*offpc)+datetime.timedelta(seconds=-1)
                    bmk = 0
                else:
                    dtend = dtstart+datetime.timedelta(minutes=Interval*PcOn)+datetime.timedelta(seconds=-1)
                    bmk = 1

                lstart.append(str(dtstart))
                lend.append(str(dtend))
                lbmk.append(bmk)

        else:

            while dtstart < endloop:

                dtstart = dtend+datetime.timedelta(seconds=1)

                # It checks the value already loaded from the last iteration into bmk variable to switch between 1 and 0
                if bmk == 1:
                    dtend = dtstart+datetime.timedelta(minutes=Interval*offpc)+datetime.timedelta(seconds=-1)
                    bmk = 0
                    if int(dtstart.strftime('%d')) != int(dtend.strftime('%d')) or dtend == datetime.datetime(int(dtstart.strftime('%Y')), int(dtstart.strftime('%m')), int(dtstart.strftime('%d')), 23, 59, 59):
                        dtend = datetime.datetime(int(dtstart.strftime('%Y')), int(dtstart.strftime('%m')), int(dtstart.strftime('%d')), 23, 59, 59)
                        bmk = 0
                        if int(dtstart.strftime('%d')) % 2 != 0:
                            lstart.append(str(dtstart))
                            lend.append(str(dtend))
                            lbmk.append(bmk)
                            dtstart = dtend+datetime.timedelta(seconds=1)
                            dtend = dtstart+datetime.timedelta(minutes=Interval*offpc)+datetime.timedelta(seconds=-1)
                            bmk = 0
                        else:
                            lstart.append(str(dtstart))
                            lend.append(str(dtend))
                            lbmk.append(bmk)
                            dtstart = dtend+datetime.timedelta(seconds=1)
                            dtend = dtstart+datetime.timedelta(minutes=Interval*PcOn)+datetime.timedelta(seconds=-1)
                            bmk = 1
                else:
                    dtend = dtstart+datetime.timedelta(minutes=Interval*PcOn)+datetime.timedelta(seconds=-1)
                    bmk = 1
                    if int(dtstart.strftime('%d')) != int(dtend.strftime('%d')) or dtend == datetime.datetime(int(dtstart.strftime('%Y')), int(dtstart.strftime('%m')), int(dtstart.strftime('%d')), 23, 59, 59):
                        dtend = datetime.datetime(int(dtstart.strftime('%Y')), int(dtstart.strftime('%m')), int(dtstart.strftime('%d')), 23, 59, 59)
                        bmk = 1
                        if int(dtstart.strftime('%d')) % 2 != 0:
                            lstart.append(str(dtstart))
                            lend.append(str(dtend))
                            lbmk.append(bmk)
                            dtstart = dtend+datetime.timedelta(seconds=1)
                            dtend = dtstart+datetime.timedelta(minutes=Interval*offpc)+datetime.timedelta(seconds=-1)
                            bmk = 0
                        else:
                            lstart.append(str(dtstart))
                            lend.append(str(dtend))
                            lbmk.append(bmk)
                            dtstart = dtend+datetime.timedelta(seconds=1)
                            dtend = dtstart+datetime.timedelta(minutes=Interval*PcOn)+datetime.timedelta(seconds=-1)
                            bmk = 1

                lstart.append(str(dtstart))
                lend.append(str(dtend))
                lbmk.append(bmk)

        dfbench['DtStart'] = lstart
        dfbench['DtStart'] = pd.to_datetime(dfbench['DtStart'],format='%Y-%m-%d %H:%M:%S')
        dfbench['DtEnd'] = lend
        dfbench['DtEnd'] = pd.to_datetime(dfbench['DtEnd'],format='%Y-%m-%d %H:%M:%S')
        dfbench['On_Off'] = lbmk
        dfbench['Benchmark'] = dfbench['On_Off'].apply(lambda x: True if x == 1 else False)

        dfr = dfbench[(dfbench['DtStart'] >= PlStDt) & (dfbench['DtStart'] < PlEndDt)][['DtStart','DtEnd','Benchmark','On_Off']]
        # Built in memory: nothing is written to the server, so generated plannings are never left behind
        buffer = io.BytesIO()
        dfr.to_excel(buffer, index = False)
        buffer.seek(0)
        safe_name = secure_filename(str(FlName)) or "benchmark_planning"

        return send_file(buffer, as_attachment = True, download_name = f"{safe_name}.xlsx",
                         mimetype = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")